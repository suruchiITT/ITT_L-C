import type { PipelineStage } from 'mongoose';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { percentageOf, sumMoney } from '../../shared/utils/moneyUtils';
import { bookingRepository } from '../booking/booking.repository';
import { budgetService } from '../budget/budget.service';
import type { EventDocument } from '../event/event.model';
import { eventRepository } from '../event/event.repository';
import { rsvpService } from '../guest/rsvp.service';
import { taskRepository } from '../task/task.repository';
import { userRepository } from '../user/user.repository';
import type { VendorRecord } from '../vendor/vendor.model';
import { vendorRepository } from '../vendor/vendor.repository';

interface CountPerPeriod {
  period: string;
  total: number;
}

const countPerPeriod = (match: object, dateField: string, format: string): PipelineStage[] => [
  { $match: match },
  { $group: { _id: { $dateToString: { format, date: `$${dateField}` } }, total: { $sum: 1 } } },
  { $sort: { _id: 1 } },
  { $project: { _id: 0, period: '$_id', total: 1 } },
];

/** Compares each booked vendor's rating and price, and what has been paid so far. */
const compareVendors = async (event: EventDocument) => {
  const bookings = await bookingRepository.findMany(
    { eventId: event._id, status: { $in: COMMITTED_BOOKING_STATUSES } },
    { populate: { path: 'vendor', select: 'businessName ratingAverage ratingCount' } },
  );
  return bookings.map((booking) => {
    const vendor = booking.get('vendor') as VendorRecord | null;
    const paidMilestones = booking.milestones.filter(({ status }) => status === 'PAID');
    return {
      bookingId: booking.id as string, vendorName: vendor?.businessName ?? 'Vendor', category: booking.category,
      ratingAverage: vendor?.ratingAverage ?? 0, ratingCount: vendor?.ratingCount ?? 0,
      agreedPrice: booking.quoteAmount ?? 0, paid: sumMoney(paidMilestones.map(({ amount }) => amount)), status: booking.status,
    };
  });
};

const getEventAnalytics = async (event: EventDocument) => {
  const [budget, rsvp, taskCounts, completedPerWeek, vendors] = await Promise.all([
    budgetService.getSummary(event),
    rsvpService.getRsvpSummary(event),
    taskRepository.countBy('status', { eventId: event._id }),
    taskRepository.aggregate<CountPerPeriod>(countPerPeriod({ eventId: event._id, completedAt: { $ne: null } }, 'completedAt', '%G-W%V')),
    compareVendors(event),
  ]);
  const totalTasks = Object.values(taskCounts).reduce((total, count) => total + count, 0);
  return {
    budget, rsvp, vendors,
    tasks: { countByStatus: taskCounts, completionRate: percentageOf(taskCounts.DONE ?? 0, totalTasks), completedPerWeek },
  };
};

const sumAgreedPrices = async (): Promise<number> => {
  const [result] = await bookingRepository.aggregate<{ total: number }>([
    { $match: { status: { $in: COMMITTED_BOOKING_STATUSES } } },
    { $group: { _id: null, total: { $sum: '$quoteAmount' } } },
  ]);
  return result?.total ?? 0;
};

const getPlatformAnalytics = async () => {
  const [usersByRole, eventsByType, vendorsByStatus, vendorsByCategory, bookingsByStatus, bookingValue, eventsPerMonth, topVendors] =
    await Promise.all([
      userRepository.countBy('role', { status: { $ne: 'DELETED' } }),
      eventRepository.countBy('type'),
      vendorRepository.countBy('status'),
      vendorRepository.countBy('category', { status: 'APPROVED' }),
      bookingRepository.countBy('status'),
      sumAgreedPrices(),
      eventRepository.aggregate<CountPerPeriod>(countPerPeriod({}, 'createdAt', '%Y-%m')),
      vendorRepository.findMany({ status: 'APPROVED', ratingCount: { $gt: 0 } }, { sort: { ratingAverage: -1, ratingCount: -1 }, limit: 5 }),
    ]);
  return { usersByRole, eventsByType, vendorsByStatus, vendorsByCategory, bookingsByStatus, bookingValue, eventsPerMonth, topVendors };
};

export const analyticsService = { getEventAnalytics, getPlatformAnalytics };
