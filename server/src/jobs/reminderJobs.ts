import cron from 'node-cron';
import { logger } from '../config/logger';
import { COMMITTED_BOOKING_STATUSES } from '../constants';
import { systemConfigService } from '../modules/admin/systemConfig.service';
import { bookingRepository } from '../modules/booking/booking.repository';
import type { EventDocument } from '../modules/event/event.model';
import { eventRepository } from '../modules/event/event.repository';
import { guestRepository } from '../modules/guest/guest.repository';
import { notificationService } from '../modules/notification/notification.service';
import type { TaskDocument } from '../modules/task/task.model';
import { taskRepository } from '../modules/task/task.repository';
import type { VendorRecord } from '../modules/vendor/vendor.model';
import { addDays, dayRange, daysBetween, formatDate, startOfDay } from '../shared/utils/dateUtils';
import { formatRupees } from '../shared/utils/moneyUtils';

const activeEventStatuses = ['PLANNING', 'IN_PROGRESS'];
const countdownDays = [7, 1];

/** Loads the events of a list of records once, and skips events that are finished. */
const loadActiveEvents = async (eventIds: unknown[]): Promise<Map<string, EventDocument>> => {
  const events = await eventRepository.findMany({ _id: { $in: eventIds }, status: { $in: activeEventStatuses } } as never);
  return new Map(events.map((event) => [event.id as string, event]));
};

const sendPaymentReminders = async (today: Date, reminderDays: number): Promise<void> => {
  const dueBefore = addDays(today, reminderDays + 1);
  const bookings = await bookingRepository.findMany(
    { status: { $in: COMMITTED_BOOKING_STATUSES }, milestones: { $elemMatch: { status: 'PENDING', dueDate: { $lt: dueBefore } } } } as never,
    { populate: { path: 'vendor', select: 'businessName' } },
  );
  const events = await loadActiveEvents(bookings.map(({ eventId }) => eventId));
  for (const booking of bookings) {
    const event = events.get(String(booking.eventId));
    if (!event) continue;
    const vendorName = (booking.get('vendor') as VendorRecord | null)?.businessName ?? 'your vendor';
    const duePayments = booking.milestones.filter(({ status, dueDate }) => status === 'PENDING' && dueDate < dueBefore);
    for (const { _id, title, amount, dueDate } of duePayments) {
      await notificationService.notify({
        userIds: notificationService.plannerIds(event), type: 'PAYMENT_REMINDER', title: `Payment due: ${vendorName}`,
        message: `${title} of ${formatRupees(amount)} is due on ${formatDate(dueDate)}.`,
        link: `/bookings/${booking.id}`, dedupeKey: `payment:${_id}`,
      });
    }
  }
};

const taskRecipients = (task: TaskDocument, event: EventDocument): unknown[] =>
  task.assigneeId ? [task.assigneeId] : notificationService.plannerIds(event);

const sendTaskReminders = async (today: Date, reminderDays: number): Promise<void> => {
  const dueRange = { $gte: today, $lt: addDays(today, reminderDays + 1) };
  const tasks = await taskRepository.findMany({ status: { $ne: 'DONE' }, dueDate: dueRange });
  const events = await loadActiveEvents(tasks.map(({ eventId }) => eventId));
  for (const task of tasks) {
    const event = events.get(String(task.eventId));
    if (!event) continue;
    await notificationService.notify({
      userIds: taskRecipients(task, event), type: 'TASK_REMINDER', title: `Due soon: ${task.title}`,
      message: `This task for ${event.title} is due on ${formatDate(task.dueDate)}.`,
      link: '/my-tasks', dedupeKey: `taskDue:${task.id}:${task.dueDate.toISOString()}`,
    });
  }
};

/** Whoever waits for a late task is warned too, because their own work may slip. */
const warnDownstream = async (lateTask: TaskDocument, event: EventDocument): Promise<void> => {
  const waitingTasks = await taskRepository.findMany({ dependencies: lateTask._id, status: { $ne: 'DONE' } } as never);
  for (const waitingTask of waitingTasks) {
    await notificationService.notify({
      userIds: taskRecipients(waitingTask, event), type: 'TASK_OVERDUE', title: `${waitingTask.title} may be delayed`,
      message: `It is waiting for "${lateTask.title}", which is overdue.`,
      link: '/my-tasks', dedupeKey: `downstream:${lateTask.id}:${waitingTask.id}`,
    });
  }
};

const sendOverdueAlerts = async (today: Date): Promise<void> => {
  const lateTasks = await taskRepository.findMany({ status: { $ne: 'DONE' }, dueDate: { $lt: today } });
  const events = await loadActiveEvents(lateTasks.map(({ eventId }) => eventId));
  for (const task of lateTasks) {
    const event = events.get(String(task.eventId));
    if (!event) continue;
    await notificationService.notify({
      userIds: taskRecipients(task, event), type: 'TASK_OVERDUE', title: `Overdue: ${task.title}`,
      message: `This task for ${event.title} was due on ${formatDate(task.dueDate)}.`,
      link: '/my-tasks', dedupeKey: `taskOverdue:${task.id}:${task.dueDate.toISOString()}`,
    });
    await warnDownstream(task, event);
  }
};

const sendRsvpReminders = async (today: Date, reminderDays: number): Promise<void> => {
  const deadlineRange = { $gte: today, $lt: addDays(today, reminderDays + 1) };
  const events = await eventRepository.findMany({ rsvpDeadline: deadlineRange, status: { $in: activeEventStatuses } } as never);
  for (const event of events) {
    const pendingCount = await guestRepository.count({ eventId: event._id, rsvpStatus: 'PENDING' });
    if (pendingCount === 0) continue;
    await notificationService.notify({
      userIds: notificationService.plannerIds(event), type: 'RSVP_DEADLINE', title: `${pendingCount} guests have not answered`,
      message: `The RSVP deadline for ${event.title} is ${formatDate(event.rsvpDeadline as Date)}.`,
      link: `/events/${event.id}/guests`, dedupeKey: `rsvp:${event.id}:${event.rsvpDeadline?.toISOString()}`,
    });
  }
};

const sendEventCountdowns = async (today: Date): Promise<void> => {
  const startDates = countdownDays.map((dayCount) => ({ startDate: dayRange(addDays(today, dayCount)) }));
  const events = await eventRepository.findMany({ $or: startDates, status: { $in: activeEventStatuses } } as never);
  for (const event of events) {
    const daysLeft = daysBetween(today, event.startDate);
    await notificationService.notify({
      userIds: notificationService.plannerIds(event), type: 'EVENT_COUNTDOWN',
      title: daysLeft === 1 ? `${event.title} is tomorrow` : `${event.title} is in ${daysLeft} days`,
      message: 'Check the day-of plan and any open tasks.',
      link: `/events/${event.id}`, dedupeKey: `countdown:${event.id}:${daysLeft}:${event.startDate.toISOString()}`,
    });
  }
};

/** Safe to run at any time: each reminder has a dedupe key and reaches a person only once. */
export const runReminderJobs = async (now = new Date()): Promise<void> => {
  const today = startOfDay(now);
  const config = await systemConfigService.getConfig();
  await sendPaymentReminders(today, config.paymentReminderDays);
  await sendTaskReminders(today, config.taskReminderDays);
  await sendOverdueAlerts(today);
  await sendRsvpReminders(today, config.rsvpReminderDays);
  await sendEventCountdowns(today);
};

const runAndLog = (): void => {
  runReminderJobs()
    .then(() => logger.info('Reminder jobs finished'))
    .catch((error: unknown) => logger.error({ error }, 'Reminder jobs failed'));
};

/** Checks once at startup and then every hour. */
export const scheduleReminderJobs = (): void => {
  runAndLog();
  cron.schedule('0 * * * *', runAndLog);
};
