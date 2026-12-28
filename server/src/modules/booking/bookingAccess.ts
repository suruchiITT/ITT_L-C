import type { EventPermission } from '../../constants';
import { forbidden, notFound } from '../../shared/errors/appError';
import { hasEventPermission, resolveEventPermission } from '../../shared/middlewares/eventAccess';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import type { EventDocument } from '../event/event.model';
import { eventRepository } from '../event/event.repository';
import type { VendorDocument } from '../vendor/vendor.model';
import { vendorRepository } from '../vendor/vendor.repository';
import type { BookingDocument } from './booking.model';
import { bookingRepository } from './booking.repository';

export type BookingSide = 'PLANNER' | 'VENDOR';

export interface BookingContext {
  booking: BookingDocument;
  event: EventDocument;
  vendor: VendorDocument;
  side: BookingSide;
}

const findSide = (event: EventDocument, vendor: VendorDocument, actor: AuthPrincipal, required: EventPermission): BookingSide | null => {
  if (String(vendor.userId) === actor.id) return 'VENDOR';
  return hasEventPermission(resolveEventPermission(event, actor), required) ? 'PLANNER' : null;
};

/** Loads a booking and works out which side of the deal the caller is on. */
export const loadBooking = async (bookingId: string, actor: AuthPrincipal, required: EventPermission = 'EDIT'): Promise<BookingContext> => {
  const booking = await bookingRepository.findById(bookingId);
  if (!booking) throw notFound('Booking');
  const [event, vendor] = await Promise.all([
    eventRepository.findById(booking.eventId),
    vendorRepository.findById(booking.vendorId),
  ]);
  if (!event || !vendor) throw notFound('Booking');

  const side = findSide(event, vendor, actor, required);
  if (!side) throw forbidden('You do not have access to this booking.');
  return { booking, event, vendor, side };
};

export const loadBookingAs = async (requiredSide: BookingSide, bookingId: string, actor: AuthPrincipal): Promise<BookingContext> => {
  const context = await loadBooking(bookingId, actor);
  if (context.side !== requiredSide) {
    throw forbidden(`Only the ${requiredSide.toLowerCase()} can do this.`);
  }
  return context;
};
