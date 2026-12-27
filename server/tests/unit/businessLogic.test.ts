import pino from 'pino';
import { loggerOptions } from '../../src/config/logger';
import { canTransition, assertTransition } from '../../src/modules/booking/bookingStateMachine';
import { assertScheduleMatchesTotal, createDefaultSchedule } from '../../src/modules/booking/paymentSchedule';
import { findReachedThreshold } from '../../src/modules/budget/budgetAlert.service';
import { countSeats } from '../../src/modules/guest/seating.service';
import { createsCircularDependency } from '../../src/modules/task/task.rules';
import { hasEventPermission, resolveEventPermission } from '../../src/shared/middlewares/eventAccess';
import { sanitizeValue } from '../../src/shared/middlewares/sanitizeInput';
import { detectMediaType } from '../../src/shared/middlewares/uploadFile';
import { enforceRules, findRuleViolations } from '../../src/shared/rules/ruleEngine';
import { daysBetween } from '../../src/shared/utils/dateUtils';
import { percentageOf, splitByPercentages, sumMoney } from '../../src/shared/utils/moneyUtils';
import { processInBatches } from '../../src/shared/utils/runInBackground';
import { renderEmail } from '../../src/shared/email/emailLayout';
import { toLoggedPath } from '../../src/shared/middlewares/requestLogger';
import { escapeHtml, fillTokens, htmlToPlainText, toCsv } from '../../src/shared/utils/textUtils';

describe('booking status changes', () => {
  it('follows request, quote, confirm, contract, deposit, completed', () => {
    const path = ['REQUESTED', 'QUOTED', 'CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED'] as const;
    path.slice(1).forEach((status, index) => expect(canTransition(path[index], status)).toBe(true));
  });

  it('refuses to skip steps or reopen finished bookings', () => {
    expect(canTransition('REQUESTED', 'CONFIRMED')).toBe(false);
    expect(canTransition('NEGOTIATING', 'CONFIRMED')).toBe(false);
    expect(() => assertTransition('CANCELLED', 'QUOTED')).toThrow('cannot become quoted');
  });
});

describe('payment schedule', () => {
  const today = new Date('2027-01-01');
  const eventDate = new Date('2027-02-01');

  it('always adds up to the agreed price, even with odd amounts', () => {
    const payments = createDefaultSchedule(100_000.01, eventDate, today);
    expect(sumMoney(payments.map(({ amount }) => amount))).toBe(100_000.01);
    expect(() => assertScheduleMatchesTotal(payments, 100_000.01)).not.toThrow();
  });

  it('never asks for money after the event day', () => {
    const payments = createDefaultSchedule(1000, new Date('2027-01-02'), today);
    payments.forEach(({ dueDate }) => expect(dueDate.getTime()).toBeLessThanOrEqual(new Date('2027-01-02').getTime()));
  });

  it('refuses a custom plan with the wrong total', () => {
    expect(() => assertScheduleMatchesTotal([{ title: 'All', amount: 900, dueDate: eventDate }], 1000)).toThrow('add up to');
  });
});

describe('budget thresholds', () => {
  it.each([
    [49.9, 0],
    [50, 50],
    [85, 80],
    [130, 100],
  ])('%d%% used reaches the %d%% alert', (utilization, expected) => {
    expect(findReachedThreshold(utilization, [50, 80, 100])).toBe(expected);
  });
});

describe('circular dependencies', () => {
  it('finds loops of any length', () => {
    const chain = new Map([['a', ['b']], ['b', ['c']], ['c', ['a']]]);
    expect(createsCircularDependency('a', chain)).toBe(true);
    expect(createsCircularDependency('a', new Map([['a', ['a']]]))).toBe(true);
  });

  it('accepts two paths to the same task', () => {
    const diamond = new Map([['a', ['b', 'c']], ['b', ['d']], ['c', ['d']], ['d', []]]);
    expect(createsCircularDependency('a', diamond)).toBe(false);
  });
});

describe('seats', () => {
  it('holds seats until the guest answers', () => {
    expect(countSeats({ rsvpStatus: 'PENDING', plusOnes: 2, attendingPlusOnes: 0 })).toBe(3);
    expect(countSeats({ rsvpStatus: 'ATTENDING', plusOnes: 2, attendingPlusOnes: 1 })).toBe(2);
    expect(countSeats({ rsvpStatus: 'DECLINED', plusOnes: 2, attendingPlusOnes: 0 })).toBe(0);
  });
});

describe('rule engine', () => {
  const rules = [
    { code: 'POSITIVE', evaluate: (value: number) => (value > 0 ? null : 'Must be positive.') },
    { code: 'EVEN', evaluate: async (value: number) => (value % 2 === 0 ? null : 'Must be even.') },
  ];

  it('reports every broken rule at once', async () => {
    expect(await findRuleViolations(rules, -1)).toHaveLength(2);
    await expect(enforceRules(rules, -1)).rejects.toMatchObject({ statusCode: 422 });
    await expect(enforceRules(rules, 2)).resolves.toBeUndefined();
  });
});

describe('event permissions', () => {
  const event = { ownerId: 'owner', collaborators: [{ userId: 'helper', permission: 'EDIT' }] } as never;
  const actor = (id: string, role = 'PLANNER') => ({ id, role, name: 'Test' }) as never;

  it('gives the owner and admins full access and co-planners their own level', () => {
    expect(resolveEventPermission(event, actor('owner'))).toBe('ADMIN');
    expect(resolveEventPermission(event, actor('other', 'SUPER_ADMIN'))).toBe('ADMIN');
    expect(resolveEventPermission(event, actor('helper'))).toBe('EDIT');
    expect(resolveEventPermission(event, actor('stranger'))).toBeNull();
    expect(hasEventPermission('VIEW', 'EDIT')).toBe(false);
  });
});

describe('text and input safety', () => {
  it('removes HTML tags but keeps passwords untouched', () => {
    expect(sanitizeValue({ name: '<script>x</script>Asha', password: 'a<b>c' })).toEqual({ name: 'xAsha', password: 'a<b>c' });
  });

  it('refuses Mongo operators at any depth', () => {
    expect(() => sanitizeValue({ email: { $ne: null } })).toThrow('not an allowed field');
    expect(() => sanitizeValue([{ 'a.b': 1 }])).toThrow('not an allowed field');
  });

  it('stops spreadsheet formulas and escapes commas', () => {
    expect(toCsv([['=SUM(A1)', 'a,b', 'say "hi"', -5]])).toBe(`'=SUM(A1),"a,b","say ""hi""",-5`);
  });

  it('fills known tokens only', () => {
    expect(fillTokens('Hi {{ guestName }} {{unknown}}', { guestName: 'Asha' })).toBe('Hi Asha {{unknown}}');
    expect(escapeHtml('<b>"&"</b>')).toBe('&lt;b&gt;&quot;&amp;&quot;&lt;/b&gt;');
  });

  it('gives emails a readable text version', () => {
    const html = renderEmail({ heading: 'Priya & Karan', paragraphs: ['Table <5>\nGate 2'] });
    expect(htmlToPlainText(html)).toBe('Priya & Karan\nTable <5>\nGate 2');
  });

  it('recognises files by their content', () => {
    expect(detectMediaType(Buffer.from([0x89, 0x50, 0x4e, 0x47]))?.extension).toBe('png');
    expect(detectMediaType(Buffer.from('<svg onload=alert(1)>'))).toBeUndefined();
  });
});

describe('small calculations', () => {
  it('splits, sums and compares', () => {
    expect(splitByPercentages(100, [33, 33, 34])).toEqual([33, 33, 34]);
    expect(percentageOf(5, 0)).toBe(0);
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
    expect(daysBetween(new Date('2027-01-01T23:00:00Z'), new Date('2027-01-03T01:00:00Z'))).toBe(2);
  });

  it('keeps going when one item of a batch fails', async () => {
    const handled: number[] = [];
    await processInBatches([1, 2, 3], 2, async (item) => {
      if (item === 2) throw new Error('failed');
      handled.push(item);
    });
    expect(handled).toEqual([1, 3]);
  });
});

describe('server log', () => {
  it('writes the message and stack of an error and hides login tokens', () => {
    const lines: string[] = [];
    const testLogger = pino({ ...loggerOptions, level: 'info' }, { write: (line: string) => void lines.push(line) });
    testLogger.error({ error: new Error('Disk is full'), req: { headers: { authorization: 'Bearer secret-token' } } }, 'Request failed');
    expect(JSON.parse(lines[0]).error).toMatchObject({ message: 'Disk is full', stack: expect.stringContaining('Disk is full') });
    expect(lines[0]).not.toContain('secret-token');
  });

  it('hides the secret part of private links', () => {
    expect(toLoggedPath('/invitation/very-secret-token')).toBe('/invitation/[hidden]');
    expect(toLoggedPath('/api/auth/google/callback?code=secret')).toBe('/api/auth/google/callback');
    expect(toLoggedPath('/api/events/123/invitations')).toBe('/api/events/123/invitations');
  });
});
