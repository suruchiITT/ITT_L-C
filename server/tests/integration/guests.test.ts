import ExcelJS from 'exceljs';
import request from 'supertest';
import { eventRepository } from '../../src/modules/event/event.repository';
import { guestRepository } from '../../src/modules/guest/guest.repository';
import { emailService } from '../../src/shared/email/emailService';
import { call, createEvent, createUser, daysFromNow, getApp, type TestUser, useTestApp } from '../helpers/testApp';

useTestApp();

let planner: TestUser;
let eventId: string;
beforeAll(async () => {
  planner = await createUser('PLANNER', 'Asha Planner');
});
beforeEach(async () => {
  eventId = (await createEvent(planner, { rsvpDeadline: daysFromNow(30) })).id;
});

const addGuest = async (overrides = {}) => {
  const guest = { name: 'Priya Sharma', email: 'priya@example.com', side: 'BRIDE', group: 'College', priority: 'HIGH', plusOnes: 1, ...overrides };
  return (await call('post', `/events/${eventId}/guests`, planner, guest).expect(201)).body;
};

const loginAsGuest = async (guestId: string) => {
  const { body: link } = await call('get', `/events/${eventId}/guests/${guestId}/invitation-link`, planner).expect(200);
  const { body } = await call('post', '/auth/guest-login', null, { invitationToken: link.path.split('/').pop() }).expect(200);
  return { accessToken: body.accessToken as string };
};

const importFile = (content: Buffer, fileName: string) =>
  request(getApp()).post(`/api/events/${eventId}/guests/import`).set('Authorization', `Bearer ${planner.accessToken}`).attach('file', content, fileName);

describe('guest list', () => {
  it('adds, filters, edits and removes guests without leaking invitation tokens', async () => {
    const guest = await addGuest();
    expect(guest.invitationToken).toBeUndefined();
    await call('post', `/events/${eventId}/guests`, planner, { name: 'Copy', email: 'priya@example.com' }).expect(409);
    await addGuest({ name: 'No Email', email: '', side: 'GROOM' });
    await addGuest({ name: 'No Email Either', email: '', side: 'GROOM' });

    expect((await call('get', `/events/${eventId}/guests?side=GROOM`, planner)).body).toHaveLength(2);
    expect((await call('get', `/events/${eventId}/guests?search=priya`, planner)).body).toHaveLength(1);
    const { body: edited } = await call('put', `/events/${eventId}/guests/${guest.id}`, planner, { name: 'Priya S', email: '' }).expect(200);
    expect(edited.name).toBe('Priya S');
    expect(edited.email).toBeUndefined();
    await call('delete', `/events/${eventId}/guests/${guest.id}`, planner).expect(200);
  });

  it('imports good CSV rows and explains the bad ones', async () => {
    await addGuest();
    const csv = 'Name,Email,Phone,Side,Plus Ones\nRavi,ravi@example.com,+919876543210,groom,2\nCopy,priya@example.com,,,\n,missing@example.com,,,\nBad,not-an-email,,,\n';
    const { body } = await importFile(Buffer.from(csv), 'guests.csv').expect(201);
    expect(body.importedCount).toBe(1);
    expect(body.skippedRows.map(({ rowNumber }: { rowNumber: number }) => rowNumber)).toEqual([3, 4, 5]);
    const { body: guests } = await call('get', `/events/${eventId}/guests?search=ravi`, planner);
    expect(guests[0]).toMatchObject({ phone: '+919876543210', side: 'GROOM', plusOnes: 2 });
  });

  it('imports Excel files and refuses unreadable ones', async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.addWorksheet('Guests').addRows([['name', 'email'], ['Meera', 'meera@example.com']]);
    const file = Buffer.from(await workbook.xlsx.writeBuffer());
    expect((await importFile(file, 'guests.xlsx').expect(201)).body.importedCount).toBe(1);
    await importFile(Buffer.from('PK but not a real workbook'), 'broken.xlsx').expect(400);
    await importFile(Buffer.from('email\na@example.com'), 'noname.csv').expect(400);
    await call('post', `/events/${eventId}/guests/import`, planner).expect(400);
  });
});

describe('guest invitation and RSVP', () => {
  it('lets a guest open the invitation, answer and see their table', async () => {
    const guest = await addGuest();
    const guestSession = await loginAsGuest(guest.id);
    const rsvpPath = `/events/${eventId}/guests/${guest.id}/rsvp`;
    await call('put', rsvpPath, guestSession, { status: 'ATTENDING', plusOnes: 3 }).expect(422);
    const answer = { status: 'ATTENDING', mealPreference: 'VEGETARIAN', dietaryNotes: 'No nuts', plusOnes: 1 };
    await call('put', rsvpPath, guestSession, answer).expect(200);

    const { body: table } = await call('post', `/events/${eventId}/tables`, planner, { name: 'Table 1', capacity: 2 }).expect(201);
    await call('put', `/events/${eventId}/seating`, planner, { guestId: guest.id, tableId: table.id }).expect(200);
    const { body: portal } = await call('get', '/guest-portal', guestSession).expect(200);
    expect(portal).toMatchObject({ tableName: 'Table 1', guest: { rsvpStatus: 'ATTENDING' }, event: { title: 'Sharma-Patel Wedding' } });
    expect(portal.invitation.message).toContain('Priya Sharma');

    const { body: summary } = await call('get', `/events/${eventId}/guests/rsvp-summary`, planner).expect(200);
    expect(summary).toMatchObject({ attending: 1, plusOnes: 1, expectedHeadcount: 2, responseRate: 100, mealPreferences: { VEGETARIAN: 1 } });
    const { body: notifications } = await call('get', '/notifications', planner);
    expect(notifications.items[0].title).toBe('Priya Sharma is coming');
  });

  it('keeps guests away from other guests and planner pages', async () => {
    const [guest, otherGuest] = [await addGuest(), await addGuest({ name: 'Other', email: 'other@example.com' })];
    const guestSession = await loginAsGuest(guest.id);
    await call('put', `/events/${eventId}/guests/${otherGuest.id}/rsvp`, guestSession, { status: 'DECLINED' }).expect(403);
    await call('get', `/events/${eventId}/guests`, guestSession).expect(403);
    await call('post', '/auth/guest-login', null, { invitationToken: 'x'.repeat(43) }).expect(404);
    const stranger = await createUser();
    await call('put', `/events/${eventId}/guests/${guest.id}/rsvp`, stranger, { status: 'DECLINED' }).expect(403);
  });

  it('closes RSVPs after the deadline, except for the planner', async () => {
    const guest = await addGuest();
    const guestSession = await loginAsGuest(guest.id);
    await eventRepository.updateById(eventId, { rsvpDeadline: new Date(Date.now() - 2 * 86_400_000) });
    await call('put', `/events/${eventId}/guests/${guest.id}/rsvp`, guestSession, { status: 'ATTENDING' }).expect(422);
    await call('put', `/events/${eventId}/guests/${guest.id}/rsvp`, planner, { status: 'ATTENDING' }).expect(200);
  });
});

describe('seating', () => {
  it('never seats more people than the table holds', async () => {
    const { body: table } = await call('post', `/events/${eventId}/tables`, planner, { name: 'Table 1', capacity: 3 });
    const [first, second] = [await addGuest(), await addGuest({ name: 'Ravi', email: 'ravi@example.com' })];
    const seat = (guestId: string, tableId: string | null) => call('put', `/events/${eventId}/seating`, planner, { guestId, tableId });
    await seat(first.id, table.id).expect(200);
    await seat(second.id, table.id).expect(422);
    await call('put', `/events/${eventId}/tables/${table.id}`, planner, { name: 'Table 1', capacity: 1 }).expect(422);
    await call('put', `/events/${eventId}/tables/${table.id}`, planner, { name: 'Family table', capacity: 4 }).expect(200);
    await seat(second.id, table.id).expect(200);
    expect((await call('get', `/events/${eventId}/tables`, planner)).body[0].usedSeats).toBe(4);

    await call('put', `/events/${eventId}/guests/${first.id}/rsvp`, planner, { status: 'DECLINED' }).expect(200);
    expect((await guestRepository.findById(first.id))?.tableId).toBeNull();
    await seat(first.id, table.id).expect(409);
    await seat(second.id, null).expect(200);
    await call('delete', `/events/${eventId}/tables/${table.id}`, planner).expect(200);
  });
});

describe('invitations and updates by email', () => {
  it('sends personal invitations once and broadcasts to a chosen group', async () => {
    const sendSpy = jest.spyOn(emailService, 'send').mockResolvedValue();
    const guest = await addGuest({ name: 'Priya <b>' });
    await addGuest({ name: 'No Email', email: '', side: 'GROOM' });
    const design = { templateKey: 'FESTIVE', subject: 'Join {{eventTitle}}', heading: 'Hello', message: 'Dear {{guestName}}' };
    await call('put', `/events/${eventId}/invitations`, planner, design).expect(200);
    expect((await call('get', `/events/${eventId}/invitations`, planner)).body.design.templateKey).toBe('FESTIVE');

    const { body } = await call('post', `/events/${eventId}/invitations/send`, planner, {}).expect(202);
    expect(body).toEqual({ queuedCount: 1, withoutEmailCount: 1 });
    for (let attempt = 0; attempt < 50 && !(await guestRepository.findById(guest.id))?.invitationSentAt; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    expect(sendSpy.mock.calls[0][0]).toMatchObject({ to: 'priya@example.com', subject: 'Join Sharma-Patel Wedding' });
    await call('post', `/events/${eventId}/invitations/send`, planner, {}).expect(400);

    const update = { subject: 'Parking', message: 'Use gate 2', segment: { side: 'BRIDE' } };
    const { body: broadcast } = await call('post', `/events/${eventId}/guests/broadcast`, planner, update).expect(201);
    expect(broadcast.recipientIds).toEqual([guest.id]);
    await call('post', `/events/${eventId}/guests/broadcast`, planner, { ...update, segment: { group: 'Nobody' } }).expect(400);
    expect((await call('get', '/guest-portal', await loginAsGuest(guest.id))).body.updates[0].subject).toBe('Parking');
    expect((await call('get', `/events/${eventId}/guests/broadcast`, planner)).body).toHaveLength(1);
    sendSpy.mockRestore();
  });
});
