import { call, createEvent, createUser, createVendor, daysFromNow, type TestUser, useTestApp } from '../helpers/testApp';

useTestApp();

let planner: TestUser;
let eventId: string;
beforeAll(async () => {
  planner = await createUser('PLANNER', 'Asha Planner');
});
beforeEach(async () => {
  eventId = (await createEvent(planner)).id;
});

const setBudget = (body: object) => call('post', `/events/${eventId}/budget`, planner, body);
const logExpense = (overrides = {}) =>
  call('post', `/events/${eventId}/expenses`, planner, {
    title: 'Venue advance', amount: 25_000, category: 'VENUE', paymentMethod: 'BANK_TRANSFER', date: daysFromNow(0), ...overrides,
  });

describe('budget', () => {
  it('saves allocations and refuses more than the total', async () => {
    await setBudget({ totalBudget: 100, allocations: [{ category: 'VENUE', amount: 101 }] }).expect(422);
    const twice = [{ category: 'VENUE', amount: 1 }, { category: 'VENUE', amount: 2 }];
    await setBudget({ totalBudget: 100, allocations: twice }).expect(400);
    const { body } = await setBudget({ totalBudget: 100_000, allocations: [{ category: 'VENUE', amount: 60_000 }] }).expect(200);
    expect(body).toMatchObject({ totalBudget: 100_000, totalAllocated: 60_000 });
    expect(body.categories).toHaveLength(1);
    const { body: suggestions } = await call('get', `/events/${eventId}/budget/suggestions?totalBudget=1000`, planner);
    expect(suggestions.reduce((total: number, { amount }: { amount: number }) => total + amount, 0)).toBe(1000);
  });

  it('tracks spending, spots duplicates and keeps totals right after a delete', async () => {
    await setBudget({ totalBudget: 100_000, allocations: [{ category: 'VENUE', amount: 60_000 }] });
    const { body: expense } = await logExpense().expect(201);
    const duplicate = await logExpense({ title: 'VENUE ADVANCE' }).expect(409);
    expect(duplicate.body.error.code).toBe('DUPLICATE_EXPENSE');
    await logExpense({ allowDuplicate: true }).expect(201);

    const summary = () => call('get', `/events/${eventId}/budget/summary`, planner);
    expect((await summary()).body.categories[0]).toMatchObject({ spent: 50_000, variance: 10_000 });
    await call('delete', `/events/${eventId}/expenses/${expense.id}`, planner).expect(200);
    expect((await summary()).body.totalSpent).toBe(25_000);
    await logExpense({ vendorId: 'aaaaaaaaaaaaaaaaaaaaaaaa' }).expect(404);
    await call('delete', `/events/${eventId}/expenses/${expense.id}`, planner).expect(404);
  });

  it('alerts once for each threshold and again after spending dropped', async () => {
    const owner = await createUser();
    const event = await createEvent(owner, { totalBudget: 1000 });
    const spend = (title: string, amount: number) =>
      call('post', `/events/${event.id}/expenses`, owner, { title, amount, category: 'VENUE', paymentMethod: 'CASH', date: daysFromNow(0) });
    const alertTitles = async () =>
      (await call('get', '/notifications', owner)).body.items.map(({ title }: { title: string }) => title).reverse();

    await spend('a', 500);
    await spend('b', 100);
    expect(await alertTitles()).toEqual(['50% of the budget is used']);
    const { body: large } = await spend('c', 400);
    expect(await alertTitles()).toEqual(['50% of the budget is used', 'The budget is used up']);
    await call('delete', `/events/${event.id}/expenses/${large.id}`, owner);
    await spend('d', 250);
    expect(await alertTitles()).toHaveLength(3);
  });

  it('exports CSV and PDF reports', async () => {
    await logExpense({ title: '=HYPERLINK("bad")' });
    const csv = await call('get', `/events/${eventId}/budget/export?format=csv`, planner).expect(200);
    expect(csv.text).toContain(`"'=HYPERLINK(""bad"")"`);
    const pdf = await call('get', `/events/${eventId}/budget/export?format=pdf`, planner).expect(200);
    expect(pdf.headers['content-disposition']).toContain('budget-report.pdf');
    expect(pdf.body.subarray(0, 4).toString()).toBe('%PDF');
  });
});

describe('tasks', () => {
  const addTask = async (overrides = {}) =>
    (await call('post', `/events/${eventId}/tasks`, planner, { title: 'Finalise menu', dueDate: daysFromNow(20), ...overrides }).expect(201)).body;
  const updateTask = (taskId: string, changes: object) => call('put', `/events/${eventId}/tasks/${taskId}`, planner, changes);

  it('waits for dependencies and refuses loops', async () => {
    const first = await addTask({ title: 'Choose caterer' });
    const second = await addTask({ dependencies: [first.id] });
    const blocked = await updateTask(second.id, { status: 'IN_PROGRESS' }).expect(422);
    expect(blocked.body.error.message).toContain('Choose caterer');
    await updateTask(first.id, { dependencies: [second.id] }).expect(422);
    await updateTask(first.id, { dependencies: ['aaaaaaaaaaaaaaaaaaaaaaaa'] }).expect(400);

    expect((await updateTask(first.id, { status: 'DONE' }).expect(200)).body.completedAt).toBeTruthy();
    await updateTask(second.id, { status: 'IN_PROGRESS' }).expect(200);
    expect((await updateTask(first.id, { status: 'TODO' }).expect(200)).body.completedAt).toBeNull();
    await call('delete', `/events/${eventId}/tasks/${first.id}`, planner).expect(200);
    await updateTask(first.id, { status: 'DONE' }).expect(404);
  });

  it('shows kanban and timeline views', async () => {
    await addTask({ status: 'BLOCKED' });
    const { body: kanban } = await call('get', `/events/${eventId}/tasks?view=kanban`, planner);
    expect(Object.keys(kanban)).toEqual(['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE']);
    expect(kanban.BLOCKED).toHaveLength(1);
    const { body: timeline } = await call('get', `/events/${eventId}/tasks?view=timeline`, planner);
    expect(timeline.every((task: { startDate: string; dueDate: string }) => task.startDate <= task.dueDate)).toBe(true);
  });

  it('gives tasks to booked vendors, who can report progress', async () => {
    const { user: vendorUser, vendorId } = await createVendor();
    const task = { title: 'Send menu', dueDate: daysFromNow(10), assigneeId: vendorUser.id };
    await call('post', `/events/${eventId}/tasks`, planner, task).expect(400);
    await call('post', `/events/${eventId}/bookings`, planner, { vendorId, requestedDate: daysFromNow(60) }).expect(201);
    const { body: created } = await call('post', `/events/${eventId}/tasks`, planner, task).expect(201);
    expect(created.assignee.name).toBe('Vendor Person');

    expect((await call('get', '/tasks/assigned', vendorUser)).body[0].event.title).toBe('Sharma-Patel Wedding');
    await call('put', `/tasks/${created.id}/status`, vendorUser, { status: 'DONE' }).expect(200);
    await call('put', `/tasks/${created.id}/status`, await createUser('VENDOR'), { status: 'TODO' }).expect(404);
    await call('get', `/events/${eventId}/tasks`, vendorUser).expect(403);
  });
});
