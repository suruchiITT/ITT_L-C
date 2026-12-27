import { bookingRepository } from '../../src/modules/booking/booking.repository';
import { call, createEvent, createUser, createVendor, daysFromNow, type TestUser, useTestApp } from '../helpers/testApp';

useTestApp();

let planner: TestUser;
beforeAll(async () => {
  planner = await createUser('PLANNER', 'Asha Planner');
});

const requestBooking = (eventId: string, vendorId: string, overrides = {}) =>
  call('post', `/events/${eventId}/bookings`, planner, { vendorId, requestedDate: daysFromNow(60), message: 'For 300 guests', ...overrides });

const errorCodes = (body: { error: { details: { code: string }[] } }) => body.error.details.map(({ code }) => code);

/** Takes a new booking up to the confirmed state. */
const createConfirmedBooking = async (amount = 100_000, vendorOverrides = {}) => {
  const event = await createEvent(planner);
  const vendor = await createVendor(vendorOverrides);
  const { body: booking } = await requestBooking(event.id, vendor.vendorId).expect(201);
  await call('put', `/bookings/${booking.id}/quote`, vendor.user, { amount }).expect(200);
  const { body: confirmed } = await call('put', `/bookings/${booking.id}/confirm`, planner, {}).expect(200);
  return { event, vendor, booking: confirmed };
};

describe('booking workflow', () => {
  it('goes from request to review', async () => {
    const event = await createEvent(planner);
    const { user: vendorUser, vendorId } = await createVendor();
    const { body: booking } = await requestBooking(event.id, vendorId).expect(201);
    expect(booking).toMatchObject({ status: 'REQUESTED', category: 'CATERING', vendor: { businessName: 'Royal Caterers' } });
    const path = `/bookings/${booking.id}`;

    await call('put', `${path}/quote`, vendorUser, { amount: 120_000, note: 'All inclusive' }).expect(200);
    await call('put', `${path}/counter-offer`, planner, { amount: 100_000 }).expect(200);
    await call('put', `${path}/confirm`, planner, {}).expect(409);
    await call('put', `${path}/quote`, vendorUser, { amount: 110_000 }).expect(200);
    const { body: confirmed } = await call('put', `${path}/confirm`, planner, {}).expect(200);
    expect(confirmed.milestones.map(({ amount }: { amount: number }) => amount)).toEqual([33_000, 44_000, 33_000]);
    expect(confirmed.offers).toHaveLength(3);

    const payPath = `${path}/milestones/${confirmed.milestones[0].id}/pay`;
    await call('put', payPath, planner, { paymentMethod: 'UPI' }).expect(409);
    await call('put', `${path}/contract`, vendorUser, { contractUrl: '/uploads/contract.pdf' }).expect(200);
    const { body: paid } = await call('put', payPath, planner, { paymentMethod: 'UPI', reference: 'UPI-1' }).expect(200);
    expect(paid).toMatchObject({ status: 'DEPOSIT_PAID' });
    expect(paid.milestones[0]).toMatchObject({ status: 'PAID', paymentReference: 'UPI-1' });

    await call('put', `${path}/check-in`, vendorUser, { isCheckedIn: true }).expect(200);
    await call('put', `${path}/complete`, planner).expect(422);
    await bookingRepository.updateById(booking.id, { requestedDate: new Date(Date.now() - 86_400_000) });
    await call('put', `${path}/complete`, planner).expect(200);

    const { body: review } = await call('post', `${path}/review`, planner, { rating: 4, comment: 'Lovely food' }).expect(201);
    await call('post', `${path}/review`, planner, { rating: 5 }).expect(409);
    await call('put', `/reviews/${review.id}/reply`, vendorUser, { vendorReply: 'Thank you' }).expect(200);
    expect((await call('get', `${path}/review`, vendorUser)).body.vendorReply).toBe('Thank you');
    expect((await call('get', `/vendors/${vendorId}`, planner)).body).toMatchObject({ ratingAverage: 4, ratingCount: 1 });
    expect((await call('get', `/vendors/${vendorId}/reviews`, planner)).body).toHaveLength(1);
  });

  it('turns a payment into an expense that cannot be deleted or repeated', async () => {
    const { event, vendor, booking } = await createConfirmedBooking();
    await call('put', `/bookings/${booking.id}/contract`, vendor.user, { contractUrl: '/uploads/contract.pdf' });
    const payPath = `/bookings/${booking.id}/milestones/${booking.milestones[0].id}/pay`;
    const answers = await Promise.all([1, 2].map(() => call('put', payPath, planner, { paymentMethod: 'CASH' })));
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);

    const { body: budget } = await call('get', `/events/${event.id}/budget/summary`, planner);
    expect(budget).toMatchObject({ totalSpent: 30_000, totalCommitted: 70_000 });
    expect(budget.pendingPayments).toHaveLength(2);
    const { body: expenses } = await call('get', `/events/${event.id}/expenses`, planner);
    await call('delete', `/events/${event.id}/expenses/${expenses[0].id}`, planner).expect(409);
  });

  it('cancels only the unpaid payments', async () => {
    const { event, vendor, booking } = await createConfirmedBooking();
    await call('put', `/bookings/${booking.id}/cancel`, vendor.user, {}).expect(400);
    const { body } = await call('put', `/bookings/${booking.id}/cancel`, vendor.user, { reason: 'Kitchen closed' }).expect(200);
    expect(body.status).toBe('CANCELLED');
    expect(body.milestones.every(({ status }: { status: string }) => status === 'CANCELLED')).toBe(true);
    await requestBooking(event.id, vendor.vendorId).expect(201);
  });

  it('accepts a custom payment plan only when it matches the price', async () => {
    const event = await createEvent(planner);
    const { user, vendorId } = await createVendor();
    const { body: booking } = await requestBooking(event.id, vendorId);
    await call('put', `/bookings/${booking.id}/quote`, user, { amount: 50_000 });
    const plan = (amount: number) => ({ milestones: [{ title: 'Everything', amount, dueDate: daysFromNow(30) }] });
    await call('put', `/bookings/${booking.id}/confirm`, planner, plan(40_000)).expect(422);
    await call('put', `/bookings/${booking.id}/confirm`, planner, plan(50_000)).expect(200);
  });
});

describe('booking rules', () => {
  it('refuses vendors that are not approved and dates outside the event', async () => {
    const event = await createEvent(planner);
    const { vendorId } = await createVendor({}, false);
    const { body } = await requestBooking(event.id, vendorId, { requestedDate: daysFromNow(100) }).expect(422);
    expect(errorCodes(body)).toEqual(['VENDOR_NOT_APPROVED', 'DATE_OUTSIDE_EVENT']);
  });

  it('refuses blocked days, days already booked and prices above the budget', async () => {
    const { vendor, booking } = await createConfirmedBooking();
    const secondEvent = await createEvent(planner);
    expect(errorCodes((await requestBooking(secondEvent.id, vendor.vendorId).expect(422)).body)).toEqual(['VENDOR_NOT_AVAILABLE']);
    expect(booking.status).toBe('CONFIRMED');

    await call('put', '/vendors/me/availability', vendor.user, { blockedDates: [daysFromNow(61)] }).expect(200);
    await requestBooking(secondEvent.id, vendor.vendorId, { requestedDate: daysFromNow(61) }).expect(422);
    const { body: allowed } = await requestBooking(secondEvent.id, vendor.vendorId, { requestedDate: daysFromNow(62) }).expect(201);
    await call('put', `/bookings/${allowed.id}/quote`, vendor.user, { amount: 900_000 });
    const tooExpensive = await call('put', `/bookings/${allowed.id}/confirm`, planner, {}).expect(422);
    expect(errorCodes(tooExpensive.body)).toEqual(['INSUFFICIENT_BUDGET']);
  });

  it('allows several quotes but only one confirmed vendor per category', async () => {
    const { event } = await createConfirmedBooking();
    const { vendorId } = await createVendor({ businessName: 'Second Caterer' });
    expect(errorCodes((await requestBooking(event.id, vendorId).expect(422)).body)).toEqual(['CATEGORY_ALREADY_BOOKED']);
    const otherEvent = await createEvent(planner);
    await requestBooking(otherEvent.id, vendorId).expect(201);
    await requestBooking(otherEvent.id, vendorId).expect(409);
  });

  it('checks the ceremony date', async () => {
    const event = await createEvent(planner);
    const { vendorId } = await createVendor();
    const haldi = { title: 'Haldi', date: daysFromNow(61), startTime: '09:00', endTime: '12:00' };
    const { body: subEvent } = await call('post', `/events/${event.id}/sub-events`, planner, haldi);
    await requestBooking(event.id, vendorId, { subEventId: subEvent.id }).expect(422);
    await requestBooking(event.id, vendorId, { subEventId: subEvent.id, requestedDate: daysFromNow(61) }).expect(201);
    await call('delete', `/events/${event.id}/sub-events/${subEvent.id}`, planner).expect(409);
  });

  it('keeps strangers out and blocks deleting an event with confirmed vendors', async () => {
    const { event, vendor, booking } = await createConfirmedBooking();
    const strangers = [await createUser(), (await createVendor()).user];
    for (const stranger of strangers) await call('get', `/bookings/${booking.id}`, stranger).expect(403);
    expect((await call('get', `/bookings/${booking.id}`, vendor.user)).body.side).toBe('VENDOR');
    await call('delete', `/events/${event.id}`, planner).expect(409);
  });
});

describe('vendor marketplace', () => {
  const search = (query: string) => call('get', `/vendors?${query}`, planner);

  it('filters by category, place, price, text and free days', async () => {
    const { user, vendorId } = await createVendor({
      businessName: 'Lotus Lens Studio', category: 'PHOTOGRAPHY', services: ['Candid'], serviceArea: ['Jaipur'],
      priceRange: { min: 80_000, max: 200_000, unit: 'per event' },
    });
    expect((await search('category=PHOTOGRAPHY&location=jaipur&maxPrice=90000')).body.items).toHaveLength(1);
    expect((await search('search=candid')).body.items[0].businessName).toBe('Lotus Lens Studio');
    expect((await search('category=PHOTOGRAPHY&maxPrice=1000')).body.totalItems).toBe(0);
    expect((await search('category=PHOTOGRAPHY&minRating=4')).body.totalItems).toBe(0);
    await call('put', '/vendors/me/availability', user, { blockedDates: [daysFromNow(10)] });
    expect((await search(`category=PHOTOGRAPHY&availableOn=${daysFromNow(10)}`)).body.totalItems).toBe(0);
    expect((await search(`category=PHOTOGRAPHY&availableOn=${daysFromNow(11)}`)).body.totalItems).toBe(1);
    expect((await call('get', `/vendors/${vendorId}/availability`, planner)).body.blockedDates).toHaveLength(1);
  });

  it('hides fully booked vendors on that day', async () => {
    const { vendor } = await createConfirmedBooking(50_000, { businessName: 'Busy Caterer', serviceArea: ['Udaipur'] });
    expect(vendor.vendorId).toBeTruthy();
    expect((await search(`location=Udaipur&availableOn=${daysFromNow(60)}`)).body.totalItems).toBe(0);
    expect((await search('location=Udaipur')).body.totalItems).toBe(1);
  });

  it('keeps documents private and unapproved profiles hidden', async () => {
    const documents = [{ title: 'GST certificate', url: '/uploads/gst.pdf' }];
    const { user, vendorId } = await createVendor({ documents }, false);
    await call('get', `/vendors/${vendorId}`, planner).expect(404);
    expect((await call('get', `/vendors/${vendorId}`, user).expect(200)).body.documents).toBeUndefined();
    expect((await call('get', '/vendors/me', user)).body.documents).toHaveLength(1);
    await call('post', '/vendors/register', user, { businessName: 'Again', category: 'VENUE', priceRange: { min: 1, max: 2, unit: 'x' }, serviceArea: ['Pune'] }).expect(409);
  });

  it('updates the profile and shows the vendor dashboard', async () => {
    const { vendor } = await createConfirmedBooking();
    const packages = [{ name: 'Gold', price: 90_000 }];
    expect((await call('put', '/vendors/me', vendor.user, { packages }).expect(200)).body.packages).toHaveLength(1);
    await call('put', '/vendors/me', vendor.user, { priceRange: { min: 10, max: 5, unit: 'x' } }).expect(400);
    const { body } = await call('get', '/dashboard', vendor.user).expect(200);
    expect(body).toMatchObject({ earnings: { received: 0, expected: 100_000 } });
    expect((await call('get', '/bookings?status=CONFIRMED', vendor.user)).body).toHaveLength(1);
    expect((await call('get', '/dashboard', await createUser('VENDOR'))).body).toEqual({ vendor: null });
  });
});
