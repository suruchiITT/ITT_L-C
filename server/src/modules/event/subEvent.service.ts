import { conflict, notFound, ruleViolation } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import { taskRepository } from '../task/task.repository';
import type { EventDocument } from './event.model';
import { subEventRepository } from './event.repository';
import { isWithinEvent } from './event.rules';
import type { ScheduleItemInput, SubEventInput } from './event.validation';

const assertWithinEvent = (event: EventDocument, date: Date): void => {
  if (!isWithinEvent(date, event)) throw ruleViolation('The ceremony date must fall within the event dates.');
};

const findSubEvent = async (event: EventDocument, subEventId: string) => {
  const subEvent = await subEventRepository.findOne({ _id: subEventId, eventId: event._id } as never);
  if (!subEvent) throw notFound('Ceremony');
  return subEvent;
};

const recordChange = (event: EventDocument, actor: AuthPrincipal, action: string, details: string) => {
  realtimeGateway.announceEventChange(event._id, 'SUB_EVENTS');
  return auditService.record(actor, { action, resource: 'SUB_EVENT', eventId: event._id, details: `${actor.name} ${details}` });
};

const listSubEvents = (event: EventDocument) =>
  subEventRepository.findMany({ eventId: event._id }, { sort: { date: 1, startTime: 1 } });

const addSubEvent = async (event: EventDocument, actor: AuthPrincipal, input: SubEventInput) => {
  assertWithinEvent(event, input.date);
  const subEvent = await subEventRepository.create({ ...input, eventId: event._id });
  await recordChange(event, actor, 'SUB_EVENT_ADDED', `added the ceremony ${subEvent.title}`);
  return subEvent;
};

const updateSubEvent = async (event: EventDocument, actor: AuthPrincipal, subEventId: string, input: SubEventInput) => {
  assertWithinEvent(event, input.date);
  const subEvent = await findSubEvent(event, subEventId);
  await subEvent.set(input).save();
  await recordChange(event, actor, 'SUB_EVENT_UPDATED', `updated the ceremony ${subEvent.title}`);
  return subEvent;
};

const deleteSubEvent = async (event: EventDocument, actor: AuthPrincipal, subEventId: string): Promise<void> => {
  const subEvent = await findSubEvent(event, subEventId);
  if (await bookingRepository.exists({ subEventId: subEvent._id, status: { $ne: 'CANCELLED' } })) {
    throw conflict('Vendors are booked for this ceremony. Cancel those bookings first.');
  }
  await taskRepository.updateMany({ subEventId: subEvent._id }, { subEventId: null });
  await subEventRepository.deleteById(subEvent._id);
  await recordChange(event, actor, 'SUB_EVENT_DELETED', `removed the ceremony ${subEvent.title}`);
};

const addScheduleItem = async (event: EventDocument, subEventId: string, input: ScheduleItemInput) => {
  const subEvent = await findSubEvent(event, subEventId);
  subEvent.scheduleItems.push(input);
  await subEvent.save();
  realtimeGateway.announceEventChange(event._id, 'DAY_OF');
  return subEvent;
};

const updateScheduleItem = async (event: EventDocument, subEventId: string, itemId: string, input: ScheduleItemInput) => {
  const subEvent = await findSubEvent(event, subEventId);
  const item = subEvent.scheduleItems.id(itemId);
  if (!item) throw notFound('Schedule item');
  item.set(input);
  await subEvent.save();
  realtimeGateway.announceEventChange(event._id, 'DAY_OF');
  return subEvent;
};

const deleteScheduleItem = async (event: EventDocument, subEventId: string, itemId: string) => {
  const subEvent = await findSubEvent(event, subEventId);
  subEvent.scheduleItems.pull(itemId);
  await subEvent.save();
  realtimeGateway.announceEventChange(event._id, 'DAY_OF');
  return subEvent;
};

export const subEventService = {
  findSubEvent, listSubEvents, addSubEvent, updateSubEvent, deleteSubEvent, addScheduleItem, updateScheduleItem, deleteScheduleItem,
};
