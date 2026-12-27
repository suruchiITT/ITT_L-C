import type { Types } from 'mongoose';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import type { BusinessRule } from '../../shared/rules/ruleEngine';
import { isSameDay } from '../../shared/utils/dateUtils';
import { formatRupees } from '../../shared/utils/moneyUtils';
import { humanizeCode } from '../../shared/utils/textUtils';
import { budgetService } from '../budget/budget.service';
import type { EventDocument } from '../event/event.model';
import { isWithinEvent } from '../event/event.rules';
import type { VendorDocument } from '../vendor/vendor.model';
import { isVendorAvailable } from '../vendor/vendorSearch.service';
import { bookingRepository } from './booking.repository';

export interface BookingRuleContext {
  event: EventDocument;
  vendor: VendorDocument;
  requestedDate: Date;
  subEventId: Types.ObjectId | null;
  /** Agreed price; 0 while the vendor has not quoted yet. */
  amount: number;
  /** The booking being confirmed, so it is not compared with itself. */
  bookingId?: Types.ObjectId;
}

const vendorIsApproved = ({ vendor }: BookingRuleContext): string | null =>
  vendor.status === 'APPROVED' ? null : `${vendor.businessName} is not an approved vendor.`;

const dateIsDuringEvent = ({ event, requestedDate }: BookingRuleContext): string | null =>
  isWithinEvent(requestedDate, event) ? null : 'The booking date must fall within the event dates.';

const vendorIsAvailable = async ({ vendor, requestedDate, bookingId }: BookingRuleContext) =>
  (await isVendorAvailable(vendor, requestedDate, bookingId))
    ? null
    : `${vendor.businessName} is not available on this date.`;

const budgetIsSufficient = async ({ event, vendor, amount }: BookingRuleContext) => {
  const remaining = await budgetService.getRemainingForCategory(event._id, vendor.category);
  if (remaining > 0 && amount <= remaining) return null;
  const categoryName = humanizeCode(vendor.category).toLowerCase();
  return `The ${categoryName} budget has only ${formatRupees(Math.max(0, remaining))} left. Raise it before booking.`;
};

/** Planners may ask several caterers for a quote, but can confirm only one per ceremony. */
const categoryIsNotBookedYet = async ({ event, vendor, subEventId, bookingId }: BookingRuleContext) => {
  const isBooked = await bookingRepository.exists({
    eventId: event._id,
    subEventId,
    category: vendor.category,
    status: { $in: COMMITTED_BOOKING_STATUSES },
    _id: { $ne: bookingId },
  } as never);
  return isBooked ? `A ${humanizeCode(vendor.category).toLowerCase()} vendor is already booked for this ceremony.` : null;
};

export const bookingRules: BusinessRule<BookingRuleContext>[] = [
  { code: 'VENDOR_NOT_APPROVED', evaluate: vendorIsApproved },
  { code: 'DATE_OUTSIDE_EVENT', evaluate: dateIsDuringEvent },
  { code: 'VENDOR_NOT_AVAILABLE', evaluate: vendorIsAvailable },
  { code: 'INSUFFICIENT_BUDGET', evaluate: budgetIsSufficient },
  { code: 'CATEGORY_ALREADY_BOOKED', evaluate: categoryIsNotBookedYet },
];

export const isCeremonyDay = (requestedDate: Date, ceremonyDate: Date): boolean => isSameDay(requestedDate, ceremonyDate);
