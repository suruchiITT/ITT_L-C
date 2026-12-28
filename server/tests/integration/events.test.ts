import { call, createEvent, createUser, createVendor, daysFromNow, eventInput, type TestUser, useTestApp } from '../helpers/testApp';

useTestApp();

let planner: TestUser;
beforeAll(async () => {
  planner = await createUser('PLANNER', 'Asha Planner');
});

const ceremony = (overrides = {}) => ({ title: 'Haldi', date: daysFromNow(61), startTime: '09:00', endTime: '12:00', ...overrides });

describe('creating events', () => {
  it('creates the checklist, budget split and ceremonies from the template', async () => {
    const event = await createEvent(planner, { includeTemplateSubEvents: true });
    const [tasks, budget, subEvents] = await Promise.all([
      call('get', `/events/${event.id}/tasks`, planner),
      call('get', `/events/${event.id}/budget/summary`, planner),
      call('get', `/events/${event.id}/sub-events`, planner),
    ]);
    expect(tasks.body.length).toBeGreaterThan(10);
    expect(tasks.body.every(({ dueDate }: { dueDate: string }) => dueDate.slice(0, 10) >= daysFromNow(0))).toBe(true);
    expect(budget.body).toMatchObject({ totalBudget: 1_000_000, totalAllocated: 1_000_000, totalSpent: 0 });
    expect(subEvents.body.map(({ title }: { title: string }) => title)).toContain('Mehendi');
  });

  it('says clearly which fields are missing or wrong', async () => {
    const { body } = await call('post', '/events', planner, { type: 'WEDDING', startDate: 'soon', endDate: daysFromNow(5) }).expect(400);
    expect(body.error.details).toEqual([
      { field: 'title', message: 'is required' },
      { field: 'startDate', message: 'must be a date' },
      { field: 'venue', message: 'is required' },
    ]);
  });

  it('reports every broken date rule', async () => {
    const wrongDates = eventInput({ endDate: daysFromNow(50), rsvpDeadline: daysFromNow(61) });
    const { body } = await call('post', '/events', planner, wrongDates).expect(422);
    expect(body.error.details.map(({ code }: { code: string }) => code)).toEqual(['EVENT_DATE_ORDER', 'RSVP_DEADLINE']);
  });

  it('lets only planners create events', async () => {
    await call('post', '/events', await createUser('VENDOR'), eventInput()).expect(403);
  });
});

describe('event access', () => {
  it('hides events from other planners and follows the co-planner permission', async () => {
    const event = await createEvent(planner);
    const helper = await createUser('PLANNER', 'Helper');
    await call('get', `/events/${event.id}`, helper).expect(403);

    await call('post', `/events/${event.id}/collaborators`, planner, { email: helper.email, permission: 'VIEW' }).expect(200);
    expect((await call('get', `/events/${event.id}`, helper).expect(200)).body).toMatchObject({ permission: 'VIEW', isOwner: false });
    await call('put', `/events/${event.id}`, helper, { title: 'Changed' }).expect(403);

    await call('post', `/events/${event.id}/collaborators`, planner, { email: helper.email, permission: 'EDIT' }).expect(200);
    await call('put', `/events/${event.id}`, helper, { title: 'Changed' }).expect(200);
    await call('delete', `/events/${event.id}`, helper).expect(403);
    expect((await call('get', '/events', helper)).body).toHaveLength(1);

    await call('delete', `/events/${event.id}/collaborators/${helper.id}`, planner).expect(200);
    await call('get', `/events/${event.id}`, helper).expect(403);
  });

  it('only accepts registered planners as co-planners', async () => {
    const event = await createEvent(planner);
    const vendor = await createUser('VENDOR');
    await call('post', `/events/${event.id}/collaborators`, planner, { email: vendor.email, permission: 'VIEW' }).expect(400);
    await call('post', `/events/${event.id}/collaborators`, planner, { email: planner.email, permission: 'VIEW' }).expect(409);
  });

  it('answers clearly for wrong and unknown ids', async () => {
    await call('get', '/events/not-an-id', planner).expect(400);
    await call('get', '/events/aaaaaaaaaaaaaaaaaaaaaaaa', planner).expect(404);
    await call('get', '/no-such-page', planner).expect(404);
  });
});

describe('ceremonies and the day plan', () => {
  it('keeps ceremonies inside the event dates', async () => {
    const event = await createEvent(planner);
    await call('post', `/events/${event.id}/sub-events`, planner, ceremony({ date: daysFromNow(90) })).expect(422);
    const { body: haldi } = await call('post', `/events/${event.id}/sub-events`, planner, ceremony()).expect(201);
    await call('put', `/events/${event.id}/sub-events/${haldi.id}`, planner, ceremony({ title: 'Haldi morning' })).expect(200);
    await call('put', `/events/${event.id}`, planner, { startDate: daysFromNow(62) }).expect(422);
    await call('delete', `/events/${event.id}/sub-events/${haldi.id}`, planner).expect(200);
    await call('put', `/events/${event.id}`, planner, { startDate: daysFromNow(62) }).expect(200);
  });

  it('runs the day plan item by item', async () => {
    const event = await createEvent(planner);
    const { body: haldi } = await call('post', `/events/${event.id}/sub-events`, planner, ceremony({ date: daysFromNow(60) }));
    const itemsPath = `/events/${event.id}/sub-events/${haldi.id}/schedule-items`;
    const added = await call('post', itemsPath, planner, { title: 'Family arrives', startTime: '09:15' }).expect(201);
    const itemId = added.body.scheduleItems[0].id;
    await call('put', `${itemsPath}/${itemId}`, planner, { title: 'Family arrives', startTime: '09:15', status: 'DONE' }).expect(200);

    const { body: plan } = await call('get', `/events/${event.id}/day-plan`, planner).expect(200);
    expect(plan.day.slice(0, 10)).toBe(daysFromNow(60));
    expect(plan.subEvents[0].scheduleItems[0].status).toBe('DONE');
    const removed = await call('delete', `${itemsPath}/${itemId}`, planner).expect(200);
    expect(removed.body.scheduleItems).toHaveLength(0);
  });
});

describe('sharing, dashboards and deletion', () => {
  it('shows a public page without private details', async () => {
    const event = await createEvent(planner, { includeTemplateSubEvents: true });
    const { body } = await call('get', `/public/events/${event.shareCode}`).expect(200);
    expect(body).toMatchObject({ title: 'Sharma-Patel Wedding', hostName: 'Asha Planner' });
    expect(body.totalBudget).toBeUndefined();
    expect(body.schedule.length).toBeGreaterThan(0);
    await call('get', '/public/events/unknown').expect(404);
  });

  it('builds the planner, event and analytics dashboards', async () => {
    const event = await createEvent(planner);
    const dashboard = await call('get', '/dashboard', planner).expect(200);
    expect(dashboard.body.events.length).toBeGreaterThan(0);
    const eventDashboard = await call('get', `/events/${event.id}/dashboard`, planner).expect(200);
    expect(eventDashboard.body).toMatchObject({ daysLeft: 60, rsvp: { totalInvited: 0 } });
    const analytics = await call('get', `/events/${event.id}/analytics`, planner).expect(200);
    expect(analytics.body.tasks.completionRate).toBe(0);
    const activity = await call('get', `/events/${event.id}/activity`, planner).expect(200);
    expect(activity.body[0].action).toBe('EVENT_CREATED');
  });

  it('deletes an event with everything in it', async () => {
    const event = await createEvent(planner);
    await createVendor();
    await call('delete', `/events/${event.id}`, planner).expect(200);
    await call('get', `/events/${event.id}`, planner).expect(404);
  });
});
