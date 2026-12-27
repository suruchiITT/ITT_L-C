import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { io, type Socket } from 'socket.io-client';
import { runReminderJobs } from '../../src/jobs/reminderJobs';
import { notificationService } from '../../src/modules/notification/notification.service';
import { eventRepository } from '../../src/modules/event/event.repository';
import { taskRepository } from '../../src/modules/task/task.repository';
import { emailService } from '../../src/shared/email/emailService';
import { startRealtimeServer, stopRealtimeServer } from '../../src/shared/realtime/realtimeGateway';
import { storageService } from '../../src/shared/storage/storageService';
import { addDays, startOfDay } from '../../src/shared/utils/dateUtils';
import { call, createAdmin, createEvent, createUser, createVendor, daysFromNow, getApp, type TestUser, useTestApp } from '../helpers/testApp';

useTestApp();

let planner: TestUser;
let admin: TestUser;
beforeAll(async () => {
  planner = await createUser('PLANNER', 'Asha Planner');
  admin = await createAdmin();
});

const notificationTitles = async (user: TestUser): Promise<string[]> =>
  (await call('get', '/notifications', user)).body.items.map(({ title }: { title: string }) => title);

describe('chat', () => {
  it('reuses direct chats, counts unread messages and supports groups', async () => {
    const event = await createEvent(planner);
    const { user: vendorUser, vendorId } = await createVendor();
    const { body: booking } = await call('post', `/events/${event.id}/bookings`, planner, { vendorId, requestedDate: daysFromNow(60) });
    const { body: chat } = await call('post', `/bookings/${booking.id}/conversation`, planner).expect(200);
    const again = await call('post', `/events/${event.id}/conversations`, planner, { participantIds: [vendorUser.id] }).expect(201);
    expect(again.body.id).toBe(chat.id);

    const messagesPath = `/conversations/${chat.id}/messages`;
    await call('post', messagesPath, planner, { content: 'Can you share the menu?', attachments: [] }).expect(201);
    await call('post', messagesPath, planner, { content: '' }).expect(400);
    expect((await call('get', '/conversations', vendorUser)).body[0]).toMatchObject({ unreadCount: 1, lastMessageText: 'Can you share the menu?' });
    expect((await call('get', messagesPath, vendorUser)).body[0].sender.name).toBe('Asha Planner');
    expect((await call('get', '/conversations', vendorUser)).body[0].unreadCount).toBe(0);
    await call('get', messagesPath, await createUser()).expect(404);

    const group = { type: 'GROUP', title: 'Food team', participantIds: [vendorUser.id] };
    await call('post', `/events/${event.id}/conversations`, planner, group).expect(201);
    await call('post', `/events/${event.id}/conversations`, planner, { ...group, title: undefined }).expect(400);
    expect((await call('get', `/events/${event.id}/conversations`, planner)).body).toHaveLength(2);
  });
});

describe('live updates', () => {
  let httpServer: Server;
  const sockets: Socket[] = [];
  beforeAll(async () => {
    httpServer = createServer(getApp());
    startRealtimeServer(httpServer);
    await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  });
  afterAll(async () => {
    sockets.forEach((socket) => socket.disconnect());
    await stopRealtimeServer();
  });

  const connect = (accessToken: string): Socket => {
    const { port } = httpServer.address() as AddressInfo;
    const socket = io(`http://localhost:${port}`, { auth: { token: accessToken }, reconnection: false });
    sockets.push(socket);
    return socket;
  };
  const nextEvent = <TPayload>(socket: Socket, name: string) => new Promise<TPayload>((resolve) => socket.once(name, resolve));

  it('refuses unknown visitors', async () => {
    expect((await nextEvent<Error>(connect('wrong'), 'connect_error')).message).toBe('UNAUTHORIZED');
  });

  it('delivers notifications and event changes only to the right people', async () => {
    const event = await createEvent(planner);
    const stranger = await createUser();
    const [ownerSocket, strangerSocket] = [connect(planner.accessToken), connect(stranger.accessToken)];
    await Promise.all([nextEvent(ownerSocket, 'connect'), nextEvent(strangerSocket, 'connect')]);
    const strangerSpy = jest.fn();
    strangerSocket.on('event:changed', strangerSpy);
    [ownerSocket, strangerSocket].forEach((socket) => socket.emit('event:join', event.id));
    await new Promise((resolve) => setTimeout(resolve, 200));

    const change = nextEvent<{ resource: string }>(ownerSocket, 'event:changed');
    await call('put', `/events/${event.id}`, planner, { title: 'New title' }).expect(200);
    expect(['ACTIVITY', 'EVENT']).toContain((await change).resource);
    expect(strangerSpy).not.toHaveBeenCalled();
  });

  it('tells the planner about a new quote, even outside the event pages', async () => {
    const event = await createEvent(planner);
    const { user: vendorUser, vendorId } = await createVendor();
    const { body: booking } = await call('post', `/events/${event.id}/bookings`, planner, { vendorId, requestedDate: daysFromNow(60) });
    const plannerSocket = connect(planner.accessToken);
    await nextEvent(plannerSocket, 'connect');
    const change = nextEvent<{ bookingId: string }>(plannerSocket, 'booking:changed');
    await call('put', `/bookings/${booking.id}/quote`, vendorUser, { amount: 90_000 }).expect(200);
    expect(await change).toEqual({ bookingId: booking.id });
  });
});

describe('administration', () => {
  it('approves and rejects vendors, who may correct and resend', async () => {
    const documents = [{ title: 'GST certificate', url: '/uploads/gst.pdf' }];
    const { user, vendorId } = await createVendor({ businessName: 'New Vendor', documents }, false);
    expect(await notificationTitles(admin)).toContain('A vendor is waiting for approval');
    const { body: pending } = await call('get', '/admin/vendors/pending', admin).expect(200);
    expect(pending.find(({ id }: { id: string }) => id === vendorId).documents).toHaveLength(1);

    await call('put', `/admin/vendors/${vendorId}/reject`, admin, { reason: 'GST is unreadable.' }).expect(200);
    await call('put', `/admin/vendors/${vendorId}/approve`, admin).expect(409);
    const corrected = { businessName: 'New Vendor', category: 'CATERING', priceRange: { min: 1, max: 2, unit: 'per plate' }, serviceArea: ['Pune'] };
    expect((await call('post', '/vendors/register', user, corrected).expect(201)).body.status).toBe('PENDING');
    await call('put', `/admin/vendors/${vendorId}/approve`, admin).expect(200);
    await call('put', '/admin/vendors/aaaaaaaaaaaaaaaaaaaaaaaa/approve', admin).expect(404);
    expect(await notificationTitles(user)).toContain('Your vendor profile is approved');
  });

  it('manages users and protects administrators', async () => {
    const user = await createUser('PLANNER', 'Removable Person');
    const { body } = await call('get', '/admin/users?search=removable&role=PLANNER', admin).expect(200);
    expect(body).toMatchObject({ totalItems: 1, totalPages: 1 });
    await call('put', `/admin/users/${admin.id}/status`, admin, { status: 'SUSPENDED' }).expect(403);
    const event = await createEvent(user);
    await call('delete', `/admin/users/${user.id}`, admin).expect(409);
    await call('delete', `/events/${event.id}`, admin).expect(200);
    await call('delete', `/admin/users/${user.id}`, admin).expect(200);
    await call('get', '/auth/profile', user).expect(401);
    await call('delete', `/admin/users/${user.id}`, admin).expect(404);
  });

  it('manages templates and settings, and shows analytics and logs', async () => {
    const template = { name: 'Engagement', type: 'SOCIAL', checklist: [{ title: 'Buy rings', daysBefore: 20, priority: 'HIGH' }] };
    const { body: created } = await call('post', '/admin/event-templates', admin, template).expect(201);
    await call('post', '/admin/event-templates', admin, template).expect(409);
    const tooMuch = { ...template, budgetSplits: [{ category: 'VENUE', percentage: 70 }, { category: 'CATERING', percentage: 40 }] };
    await call('put', `/admin/event-templates/${created.id}`, admin, tooMuch).expect(400);
    await call('put', `/admin/event-templates/${created.id}`, admin, { ...template, name: 'Ring ceremony' }).expect(200);
    await call('delete', `/admin/event-templates/${created.id}`, admin).expect(200);
    expect((await call('get', '/event-templates', planner)).body).toHaveLength(6);

    const { body: config } = await call('get', '/admin/config', admin).expect(200);
    const changed = { ...config, budgetAlertThresholds: [90, 40, 90] };
    expect((await call('put', '/admin/config', admin, changed).expect(200)).body.budgetAlertThresholds).toEqual([40, 90]);
    await call('put', '/admin/config', admin, config).expect(200);
    expect((await call('get', '/admin/analytics', admin).expect(200)).body.usersByRole.PLANNER).toBeGreaterThan(0);
    expect((await call('get', '/admin/audit-logs?page=1&limit=5', admin).expect(200)).body.items).toHaveLength(5);
    expect((await call('get', '/admin/audit-logs?resource=vendor', admin)).body.items[0].resource).toBe('VENDOR');
    await call('get', '/admin/analytics', planner).expect(403);
  });
});

describe('scheduled reminders', () => {
  it('reminds about tasks, delays, RSVPs, payments and the event, once each', async () => {
    const owner = await createUser('PLANNER', 'Reminder Owner');
    const event = await createEvent(owner, { startDate: daysFromNow(7), endDate: daysFromNow(9), rsvpDeadline: daysFromNow(2) });
    await taskRepository.deleteMany({ eventId: event.id } as never);
    const today = startOfDay(new Date());
    const late = await taskRepository.create({ eventId: event.id as never, title: 'Late task', dueDate: addDays(today, -1) });
    await taskRepository.create({ eventId: event.id as never, title: 'Waiting task', dueDate: addDays(today, 1), dependencies: [late._id] });
    await call('post', `/events/${event.id}/guests`, owner, { name: 'Silent Guest' });
    const { user: vendorUser, vendorId } = await createVendor();
    const { body: booking } = await call('post', `/events/${event.id}/bookings`, owner, { vendorId, requestedDate: daysFromNow(8) });
    await call('put', `/bookings/${booking.id}/quote`, vendorUser, { amount: 1000 });
    await call('put', `/bookings/${booking.id}/confirm`, owner, {}).expect(200);

    await runReminderJobs();
    const titles = await notificationTitles(owner);
    expect(titles).toEqual(expect.arrayContaining([
      'Overdue: Late task', 'Waiting task may be delayed', 'Due soon: Waiting task', '1 guests have not answered',
      'Payment due: Royal Caterers', 'Sharma-Patel Wedding is in 7 days',
    ]));
    await runReminderJobs();
    expect(await notificationTitles(owner)).toHaveLength(titles.length);
  });

  it('stays quiet for finished events', async () => {
    const owner = await createUser('PLANNER', 'Quiet Owner');
    const event = await createEvent(owner, { startDate: daysFromNow(1), endDate: daysFromNow(1) });
    await eventRepository.updateById(event.id, { status: 'COMPLETED' });
    await runReminderJobs();
    expect(await notificationTitles(owner)).toHaveLength(0);
  });
});

describe('notifications, uploads and documentation', () => {
  it('marks notifications as read', async () => {
    const { items } = (await call('get', '/notifications', admin)).body;
    await call('put', `/notifications/${items[0].id}/read`, admin).expect(200);
    await call('put', '/notifications/read-all', admin).expect(200);
    expect((await call('get', '/notifications', admin)).body.unreadCount).toBe(0);
  });

  it('emails a notification unless the person turned emails off', async () => {
    const sendSpy = jest.spyOn(emailService, 'send').mockResolvedValue();
    const [reader, quietPerson] = [await createUser(), await createUser()];
    await call('put', '/auth/profile', quietPerson, { emailNotifications: false }).expect(200);
    await notificationService.notify({ userIds: [reader.id, quietPerson.id], type: 'BOOKING_UPDATE', title: 'New quote', message: 'A vendor answered.' });
    const quoteEmails = sendSpy.mock.calls.map(([message]) => message).filter(({ subject }) => subject === 'New quote');
    expect(quoteEmails.map(({ to }) => to)).toEqual([reader.email]);
    expect(await notificationTitles(quietPerson)).toEqual(['New quote']);
    sendSpy.mockRestore();
  });

  it('stores real images and refuses disguised files', async () => {
    const saveSpy = jest.spyOn(storageService, 'save').mockResolvedValue('/uploads/test.png');
    const upload = (content: Buffer) =>
      request(getApp()).post('/api/uploads').set('Authorization', `Bearer ${planner.accessToken}`).attach('file', content, 'photo.png');
    const { body } = await upload(Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2])).expect(201);
    expect(body).toEqual({ url: '/uploads/test.png', name: 'photo.png' });
    await upload(Buffer.from('<script>alert(1)</script>')).expect(400);
    saveSpy.mockRestore();
  });

  it('serves the API documentation, health check and safe headers', async () => {
    const page = await request(getApp()).get('/api/docs/').expect(200);
    expect(page.text).toContain('swagger');
    const script = await request(getApp()).get('/api/docs/swagger-ui-init.js').expect(200);
    expect(script.text).toContain('/api/events/{eventId}/guests/{guestId}/rsvp');
    const health = await call('get', '/health').expect(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-correlation-id']).toBeTruthy();
    const broken = await request(getApp()).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400);
    expect(broken.body.error.message).toContain('JSON');
  });
});
