import { addDays, dayRange, startOfDay } from '../../shared/utils/dateUtils';
import { bookingRelations, bookingRepository } from '../booking/booking.repository';
import type { EventDocument } from '../event/event.model';
import { subEventRepository } from '../event/event.repository';
import { taskRepository } from '../task/task.repository';

const activeStatuses = ['CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED'];

/** Today while the event is running; before it starts, the first day, so the plan can be reviewed. */
const defaultDay = ({ startDate, endDate }: EventDocument): Date => {
  const today = startOfDay(new Date());
  return today >= startDate && today <= addDays(endDate, 1) ? today : startDate;
};

/** The live plan for one day: ceremonies, vendor arrivals, open tasks and emergency contacts. */
export const getDayPlan = async (event: EventDocument, chosenDay?: Date) => {
  const day = startOfDay(chosenDay ?? defaultDay(event));
  const [subEvents, bookings, tasks] = await Promise.all([
    subEventRepository.findMany({ eventId: event._id, date: dayRange(day) }, { sort: { startTime: 1 } }),
    bookingRepository.findMany(
      { eventId: event._id, requestedDate: dayRange(day), status: { $in: activeStatuses } } as never,
      { populate: bookingRelations },
    ),
    taskRepository.findMany({ eventId: event._id, status: { $ne: 'DONE' }, dueDate: { $lt: addDays(day, 1) } }, {
      sort: { dueDate: 1 }, populate: { path: 'assignee', select: 'name' },
    }),
  ]);
  return { day, subEvents, bookings, tasks, emergencyContacts: event.emergencyContacts };
};
