import { COMMITTED_BOOKING_STATUSES, OPEN_BOOKING_STATUSES } from '../../constants';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { daysBetween, startOfDay } from '../../shared/utils/dateUtils';
import { percentageOf, sumMoney } from '../../shared/utils/moneyUtils';
import { auditService } from '../audit/audit.service';
import type { BookingDocument } from '../booking/booking.model';
import { bookingRelations, bookingRepository } from '../booking/booking.repository';
import { budgetItemRepository } from '../budget/budget.repository';
import { budgetService } from '../budget/budget.service';
import type { EventDocument } from '../event/event.model';
import { eventRepository, subEventRepository } from '../event/event.repository';
import { rsvpService } from '../guest/rsvp.service';
import { taskRepository } from '../task/task.repository';
import { vendorRepository } from '../vendor/vendor.repository';

const listedItems = 6;

const toEventCard = async (event: EventDocument) => {
  const [items, guests] = await Promise.all([
    budgetItemRepository.findMany({ eventId: event._id }),
    rsvpService.getRsvpSummary(event),
  ]);
  const totalSpent = sumMoney(items.map(({ spent }) => spent));
  const { id, title, type, startDate, endDate, venue, totalBudget, status } = event;
  return {
    id: id as string, title, type, startDate, endDate, venue, status, totalBudget, totalSpent,
    budgetUsedPercentage: percentageOf(totalSpent, totalBudget),
    daysLeft: daysBetween(new Date(), startDate),
    attending: guests.expectedHeadcount, totalInvited: guests.totalInvited,
  };
};

const openTaskFilter = (eventIds: unknown[]) => ({ eventId: { $in: eventIds }, status: { $ne: 'DONE' } });

const loadTaskOverview = async (eventIds: unknown[]) => {
  const today = startOfDay(new Date());
  const options = { sort: { dueDate: 1 as const }, limit: listedItems, populate: { path: 'event', select: 'title' } };
  const [pendingCount, overdueCount, overdue, upcoming] = await Promise.all([
    taskRepository.count(openTaskFilter(eventIds) as never),
    taskRepository.count({ ...openTaskFilter(eventIds), dueDate: { $lt: today } } as never),
    taskRepository.findMany({ ...openTaskFilter(eventIds), dueDate: { $lt: today } } as never, options),
    taskRepository.findMany({ ...openTaskFilter(eventIds), dueDate: { $gte: today } } as never, options),
  ]);
  return { pendingCount, overdueCount, overdue, upcoming };
};

const loadBookingOverview = async (eventIds: unknown[]) => {
  const inEvents = { eventId: { $in: eventIds } };
  const [activeCount, awaitingAnswer] = await Promise.all([
    bookingRepository.count({ ...inEvents, status: { $in: COMMITTED_BOOKING_STATUSES } } as never),
    bookingRepository.findMany({ ...inEvents, status: { $in: OPEN_BOOKING_STATUSES } } as never, {
      sort: { updatedAt: -1 }, limit: listedItems, populate: bookingRelations,
    }),
  ]);
  return { activeCount, awaitingAnswer };
};

const getPlannerDashboard = async (actor: AuthPrincipal) => {
  const events = await eventRepository.findForMember(actor.id, { status: { $in: ['PLANNING', 'IN_PROGRESS'] } });
  const eventIds = events.map(({ _id }) => _id);
  const nextEvents = events.filter(({ endDate }) => daysBetween(new Date(), endDate) >= 0).slice(0, listedItems);
  const [eventCards, tasks, bookings, pendingPayments, recentActivity] = await Promise.all([
    Promise.all(nextEvents.map(toEventCard)),
    loadTaskOverview(eventIds),
    loadBookingOverview(eventIds),
    budgetService.listPendingPayments(eventIds),
    auditService.listEventActivity(eventIds, 10),
  ]);
  return { events: eventCards, tasks, bookings, pendingPayments: pendingPayments.slice(0, listedItems), recentActivity };
};

/** Booked, paid and still-to-be-paid amounts from the vendor's side. */
const sumEarnings = (bookings: BookingDocument[]) => {
  const milestones = bookings.flatMap((booking) => [...booking.milestones]);
  const sumByStatus = (wanted: string) =>
    sumMoney(milestones.filter(({ status }) => status === wanted).map(({ amount }) => amount));
  return { received: sumByStatus('PAID'), expected: sumByStatus('PENDING') };
};

const getVendorDashboard = async (actor: AuthPrincipal) => {
  const vendor = await vendorRepository.findByUserId(actor.id);
  if (!vendor) return { vendor: null };
  const [bookings, openTaskCount] = await Promise.all([
    bookingRepository.findMany({ vendorId: vendor._id }, { sort: { requestedDate: 1 }, populate: bookingRelations }),
    taskRepository.count({ assigneeId: actor.id, status: { $ne: 'DONE' } } as never),
  ]);
  const today = startOfDay(new Date());
  const isCommitted = (booking: BookingDocument) => COMMITTED_BOOKING_STATUSES.includes(booking.status);
  return {
    vendor,
    newRequests: bookings.filter(({ status }) => status === 'REQUESTED' || status === 'NEGOTIATING'),
    upcomingBookings: bookings.filter((booking) => isCommitted(booking) && booking.requestedDate >= today).slice(0, listedItems),
    completedCount: bookings.filter(({ status }) => status === 'COMPLETED').length,
    openTaskCount,
    earnings: sumEarnings(bookings),
  };
};

const getEventDashboard = async (event: EventDocument) => {
  const [budget, rsvp, tasks, taskCounts, bookings, bookingCounts, subEvents, recentActivity] = await Promise.all([
    budgetService.getSummary(event),
    rsvpService.getRsvpSummary(event),
    loadTaskOverview([event._id]),
    taskRepository.countBy('status', { eventId: event._id }),
    loadBookingOverview([event._id]),
    bookingRepository.countBy('status', { eventId: event._id }),
    subEventRepository.findMany({ eventId: event._id }, { sort: { date: 1, startTime: 1 } }),
    auditService.listEventActivity([event._id], 12),
  ]);
  return {
    daysLeft: daysBetween(new Date(), event.startDate),
    budget, rsvp, tasks: { ...tasks, countByStatus: taskCounts },
    bookings: { ...bookings, countByStatus: bookingCounts }, subEvents, recentActivity,
  };
};

export const dashboardService = { getPlannerDashboard, getVendorDashboard, getEventDashboard };
