import type { HydratedDocument } from 'mongoose';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { conflict, notFound } from '../../shared/errors/appError';
import { paymentService } from '../../shared/payment/paymentService';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { formatRupees } from '../../shared/utils/moneyUtils';
import { expenseService } from '../budget/expense.service';
import type { BookingDocument, PaymentMilestone } from './booking.model';
import { bookingRepository } from './booking.repository';
import { announceBookingChange, bookingService, moveBooking } from './booking.service';
import type { PayMilestoneInput } from './booking.validation';
import { type BookingContext, loadBookingAs } from './bookingAccess';

type MilestoneDocument = HydratedDocument<PaymentMilestone>;

const findPayableMilestone = (booking: BookingDocument, milestoneId: string): MilestoneDocument => {
  const isPayable = COMMITTED_BOOKING_STATUSES.includes(booking.status) && booking.status !== 'CONFIRMED';
  if (!isPayable) throw conflict('Upload the signed contract before recording payments.');
  const milestone = booking.milestones.id(milestoneId) as MilestoneDocument | null;
  if (!milestone) throw notFound('Payment');
  return milestone;
};

/** Matching on "PENDING" makes sure a double click cannot record the same payment twice. */
const markAsPaid = async (booking: BookingDocument, milestone: MilestoneDocument, input: PayMilestoneInput): Promise<void> => {
  const { reference, paidAt } = await paymentService.recordPayment({
    amount: milestone.amount, method: input.paymentMethod, reference: input.reference,
  });
  const updatedBooking = await bookingRepository.updateOne(
    { _id: booking._id, milestones: { $elemMatch: { _id: milestone._id, status: 'PENDING' } } } as never,
    {
      $set: {
        'milestones.$.status': 'PAID', 'milestones.$.paidAt': paidAt,
        'milestones.$.paymentMethod': input.paymentMethod, 'milestones.$.paymentReference': reference,
      },
    },
  );
  if (!updatedBooking) throw conflict('This payment has already been recorded.');
};

const recordAsExpense = ({ booking, event, vendor }: BookingContext, actor: AuthPrincipal, milestone: MilestoneDocument, input: PayMilestoneInput) =>
  expenseService.saveExpense(event, actor, {
    title: `${vendor.businessName} - ${milestone.title}`,
    amount: milestone.amount,
    category: booking.category,
    vendorId: vendor._id,
    bookingId: booking._id,
    paymentMethod: input.paymentMethod,
    date: new Date(),
  });

export const payMilestone = async (bookingId: string, milestoneId: string, actor: AuthPrincipal, input: PayMilestoneInput) => {
  const context = await loadBookingAs('PLANNER', bookingId, actor);
  const { booking, vendor } = context;
  const milestone = findPayableMilestone(booking, milestoneId);
  await markAsPaid(booking, milestone, input);
  await recordAsExpense(context, actor, milestone, input);
  if (booking.status === 'CONTRACT_SIGNED') await moveBooking(booking, 'DEPOSIT_PAID');
  await announceBookingChange(context, actor, `${actor.name} paid ${vendor.businessName} ${formatRupees(milestone.amount)}`);
  return bookingService.getBookingDetails(bookingId);
};
