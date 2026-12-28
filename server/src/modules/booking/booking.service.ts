import type { UpdateQuery } from 'mongoose';
import type { BookingStatus } from '../../constants';
import { conflict, notFound, ruleViolation } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import { enforceRules } from '../../shared/rules/ruleEngine';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { startOfDay } from '../../shared/utils/dateUtils';
import { formatRupees } from '../../shared/utils/moneyUtils';
import { humanizeCode } from '../../shared/utils/textUtils';
import { auditService } from '../audit/audit.service';
import type { EventDocument } from '../event/event.model';
import { subEventService } from '../event/subEvent.service';
import { notificationService } from '../notification/notification.service';
import { vendorRepository } from '../vendor/vendor.repository';
import type { BookingDocument, BookingRecord } from './booking.model';
import { bookingRelations, bookingRepository } from './booking.repository';
import { bookingRules, isCeremonyDay } from './booking.rules';
import type { ConfirmBookingInput, CreateBookingInput, OfferInput } from './booking.validation';
import { type BookingContext, loadBooking, loadBookingAs } from './bookingAccess';
import { assertTransition } from './bookingStateMachine';
import { assertScheduleMatchesTotal, createDefaultSchedule } from './paymentSchedule';

const getBookingDetails = async (bookingId: unknown): Promise<BookingDocument> => {
  const booking = await bookingRepository.findById(bookingId, bookingRelations);
  if (!booking) throw notFound('Booking');
  return booking;
};

/** Saves the change in the history and tells the other side of the deal about it. */
export const announceBookingChange = async (context: BookingContext, actor: AuthPrincipal, details: string): Promise<void> => {
  const { booking, event, vendor, side } = context;
  const vendorUserId = String(vendor.userId);
  const plannerIds = notificationService.plannerIds(event, actor.id);
  await notificationService.notify({
    userIds: side === 'VENDOR' ? plannerIds : [vendorUserId], type: 'BOOKING_UPDATE',
    title: `${vendor.businessName} - ${event.title}`, message: details, link: `/bookings/${booking.id}`,
  });
  await auditService.record(actor, {
    action: 'BOOKING_UPDATED', resource: 'BOOKING', resourceId: booking._id, eventId: event._id, details,
  });
  realtimeGateway.announceEventChange(event._id, 'BOOKINGS');
  realtimeGateway.sendToUsers([vendorUserId, ...notificationService.plannerIds(event)], 'booking:changed', { bookingId: booking.id });
};

/** The old status is part of the filter, so two people cannot both move the same booking. */
export const moveBooking = async (booking: BookingDocument, status: BookingStatus, changes: UpdateQuery<BookingRecord> = {}): Promise<void> => {
  assertTransition(booking.status, status);
  const updatedBooking = await bookingRepository.updateOne({ _id: booking._id, status: booking.status }, { ...changes, status });
  if (!updatedBooking) throw conflict('This booking was just changed by someone else. Reload and try again.');
};

const resolveSubEventId = async (event: EventDocument, { subEventId, requestedDate }: CreateBookingInput) => {
  if (!subEventId) return null;
  const subEvent = await subEventService.findSubEvent(event, subEventId);
  if (!isCeremonyDay(requestedDate, subEvent.date)) {
    throw ruleViolation(`${subEvent.title} takes place on a different date than the one you chose.`);
  }
  return subEvent._id;
};

const assertNotRequestedYet = async (event: EventDocument, vendorId: string, subEventId: unknown): Promise<void> => {
  const filter = { eventId: event._id, vendorId, subEventId, status: { $ne: 'CANCELLED' } };
  if (await bookingRepository.exists(filter as never)) {
    throw conflict('You already have a booking with this vendor for this ceremony.', 'DUPLICATE_BOOKING');
  }
};

const requestBooking = async (event: EventDocument, actor: AuthPrincipal, input: CreateBookingInput) => {
  const vendor = await vendorRepository.findById(input.vendorId);
  if (!vendor) throw notFound('Vendor');
  const subEventId = await resolveSubEventId(event, input);
  const requestedDate = startOfDay(input.requestedDate);
  await assertNotRequestedYet(event, vendor.id, subEventId);
  await enforceRules(bookingRules, { event, vendor, requestedDate, subEventId, amount: 0 });

  const booking = await bookingRepository.create({
    eventId: event._id, vendorId: vendor._id, subEventId, requestedBy: actor.id as never,
    category: vendor.category, package: input.package, message: input.message, requestedDate,
  });
  await announceBookingChange({ booking, event, vendor, side: 'PLANNER' }, actor, `${actor.name} requested a booking with ${vendor.businessName}`);
  return getBookingDetails(booking._id);
};

const sendQuote = async (bookingId: string, actor: AuthPrincipal, { amount, note }: OfferInput) => {
  const context = await loadBookingAs('VENDOR', bookingId, actor);
  await moveBooking(context.booking, 'QUOTED', {
    quoteAmount: amount,
    $push: { offers: { offeredBy: 'VENDOR', amount, note, createdAt: new Date() } },
  });
  await announceBookingChange(context, actor, `${context.vendor.businessName} quoted ${formatRupees(amount)}`);
  return getBookingDetails(bookingId);
};

const sendCounterOffer = async (bookingId: string, actor: AuthPrincipal, { amount, note }: OfferInput) => {
  const context = await loadBookingAs('PLANNER', bookingId, actor);
  await moveBooking(context.booking, 'NEGOTIATING', {
    $push: { offers: { offeredBy: 'PLANNER', amount, note, createdAt: new Date() } },
  });
  await announceBookingChange(context, actor, `${actor.name} asked ${context.vendor.businessName} for ${formatRupees(amount)}`);
  return getBookingDetails(bookingId);
};

const confirmBooking = async (bookingId: string, actor: AuthPrincipal, { milestones }: ConfirmBookingInput) => {
  const context = await loadBookingAs('PLANNER', bookingId, actor);
  const { booking, event, vendor } = context;
  assertTransition(booking.status, 'CONFIRMED');
  const amount = booking.quoteAmount ?? 0;
  const { requestedDate, subEventId } = booking;
  await enforceRules(bookingRules, { event, vendor, requestedDate, subEventId, amount, bookingId: booking._id });

  const paymentSchedule = milestones?.length ? milestones : createDefaultSchedule(amount, requestedDate);
  assertScheduleMatchesTotal(paymentSchedule, amount);
  await moveBooking(booking, 'CONFIRMED', { milestones: paymentSchedule });
  await announceBookingChange(context, actor, `${actor.name} confirmed ${vendor.businessName} for ${formatRupees(amount)}`);
  return getBookingDetails(bookingId);
};

const attachContract = async (bookingId: string, actor: AuthPrincipal, contractUrl: string) => {
  const context = await loadBooking(bookingId, actor);
  await moveBooking(context.booking, 'CONTRACT_SIGNED', { contractUrl });
  await announceBookingChange(context, actor, `${actor.name} uploaded the signed contract with ${context.vendor.businessName}`);
  return getBookingDetails(bookingId);
};

const completeBooking = async (bookingId: string, actor: AuthPrincipal) => {
  const context = await loadBookingAs('PLANNER', bookingId, actor);
  if (context.booking.requestedDate > new Date()) {
    throw ruleViolation('A booking can be completed on or after the event date.');
  }
  await moveBooking(context.booking, 'COMPLETED');
  await announceBookingChange(context, actor, `${actor.name} marked the ${context.vendor.businessName} booking as completed`);
  return getBookingDetails(bookingId);
};

/** Payments already made stay in the budget; only the unpaid ones are dropped. */
const cancelBooking = async (bookingId: string, actor: AuthPrincipal, reason: string) => {
  const context = await loadBooking(bookingId, actor);
  const { booking, vendor } = context;
  const milestones = booking.milestones.map((milestone) => ({
    ...milestone.toObject(),
    status: milestone.status === 'PENDING' ? 'CANCELLED' : milestone.status,
  }));
  await moveBooking(booking, 'CANCELLED', { cancellationReason: reason, milestones });
  await announceBookingChange(context, actor, `${actor.name} cancelled the ${vendor.businessName} booking: ${reason}`);
  return getBookingDetails(bookingId);
};

const checkInVendor = async (bookingId: string, actor: AuthPrincipal, isCheckedIn: boolean) => {
  const context = await loadBooking(bookingId, actor);
  if (!['CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID'].includes(context.booking.status)) {
    throw conflict(`A booking that is ${humanizeCode(context.booking.status).toLowerCase()} cannot be checked in.`);
  }
  await bookingRepository.updateById(bookingId, { checkedInAt: isCheckedIn ? new Date() : null });
  await announceBookingChange(context, actor, `${context.vendor.businessName} ${isCheckedIn ? 'has arrived' : 'check-in was undone'}`);
  return getBookingDetails(bookingId);
};

const getBooking = async (bookingId: string, actor: AuthPrincipal) => {
  const { side } = await loadBooking(bookingId, actor, 'VIEW');
  const booking = await getBookingDetails(bookingId);
  return { ...booking.toJSON(), side };
};

const listEventBookings = (event: EventDocument) =>
  bookingRepository.findMany({ eventId: event._id }, { populate: bookingRelations });

const listVendorBookings = async (actor: AuthPrincipal, status?: BookingStatus) => {
  const vendor = await vendorRepository.findByUserId(actor.id);
  if (!vendor) return [];
  return bookingRepository.findMany({ vendorId: vendor._id, ...(status && { status }) }, { populate: bookingRelations });
};

export const bookingService = {
  getBookingDetails, requestBooking, sendQuote, sendCounterOffer, confirmBooking, attachContract,
  completeBooking, cancelBooking, checkInVendor, getBooking, listEventBookings, listVendorBookings,
};
