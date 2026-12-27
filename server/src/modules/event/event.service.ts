import type { EventStatus } from '../../constants';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { conflict, notFound, ruleViolation } from '../../shared/errors/appError';
import { hasEventPermission, resolveEventPermission } from '../../shared/middlewares/eventAccess';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import { enforceRules } from '../../shared/rules/ruleEngine';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { createRandomToken } from '../../shared/utils/tokenUtils';
import { systemConfigService } from '../admin/systemConfig.service';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import { userRepository } from '../user/user.repository';
import type { EventDocument } from './event.model';
import { eventRepository, subEventRepository } from './event.repository';
import { eventDateRules, isWithinEvent } from './event.rules';
import type { CreateEventInput, UpdateEventInput } from './event.validation';
import { deleteEventRecords } from './eventCleanup.service';
import { eventTemplateService } from './eventTemplate.service';

/** Adds what the caller may do, so the web app can hide buttons that would be refused. */
const withPermission = (event: EventDocument, actor: AuthPrincipal) => ({
  ...event.toJSON(),
  permission: resolveEventPermission(event, actor),
  isOwner: String(event.ownerId) === actor.id,
});

const createEvent = async (actor: AuthPrincipal, input: CreateEventInput) => {
  await enforceRules(eventDateRules, input);
  const { includeTemplateSubEvents, ...details } = input;
  const { budgetAlertThresholds } = await systemConfigService.getConfig();
  const event = await eventRepository.create({
    ...details,
    ownerId: actor.id as never,
    shareCode: createRandomToken(9),
    budgetAlertThresholds,
  });
  await eventTemplateService.applyTemplate(event, includeTemplateSubEvents);
  await auditService.record(actor, {
    action: 'EVENT_CREATED', resource: 'EVENT', resourceId: event._id, eventId: event._id, details: `${actor.name} created ${event.title}`,
  });
  return withPermission(event, actor);
};

const listEvents = async (actor: AuthPrincipal, status?: EventStatus) => {
  const filter = status ? { status } : {};
  const events =
    actor.role === 'SUPER_ADMIN'
      ? await eventRepository.findMany(filter, { sort: { startDate: 1 }, limit: 200 })
      : await eventRepository.findForMember(actor.id, filter);
  return events.map((event) => withPermission(event, actor));
};

/** Moving the event must not leave a ceremony outside its dates. */
const assertSubEventsStillFit = async (event: EventDocument): Promise<void> => {
  const subEvents = await subEventRepository.findMany({ eventId: event._id });
  const outside = subEvents.filter(({ date }) => !isWithinEvent(date, event));
  if (outside.length > 0) {
    const titles = outside.map(({ title }) => title).join(', ');
    throw ruleViolation(`These ceremonies fall outside the new dates: ${titles}. Move them first.`);
  }
};

const updateEvent = async (event: EventDocument, actor: AuthPrincipal, changes: UpdateEventInput) => {
  event.set(changes);
  await enforceRules(eventDateRules, event);
  if (changes.startDate || changes.endDate) await assertSubEventsStillFit(event);
  await event.save();
  await auditService.record(actor, {
    action: 'EVENT_UPDATED', resource: 'EVENT', resourceId: event._id, eventId: event._id, details: `${actor.name} updated the event details`,
  });
  realtimeGateway.announceEventChange(event._id, 'EVENT');
  return withPermission(event, actor);
};

const deleteEvent = async (event: EventDocument, actor: AuthPrincipal): Promise<void> => {
  const activeBookings = await bookingRepository.count({
    eventId: event._id,
    status: { $in: COMMITTED_BOOKING_STATUSES.filter((status) => status !== 'COMPLETED') },
  });
  if (activeBookings > 0) {
    throw conflict('This event has confirmed vendor bookings. Cancel them before deleting it.');
  }
  await deleteEventRecords(event._id);
  await auditService.record(actor, {
    action: 'EVENT_DELETED', resource: 'EVENT', resourceId: event._id, details: `${actor.name} deleted ${event.title}`,
  });
};

/** The page behind the shareable link. It never includes budget, guests or contacts. */
const getSharedEvent = async (shareCode: string) => {
  const event = await eventRepository.findOne({ shareCode });
  if (!event || event.status === 'ARCHIVED') throw notFound('Event');
  const [owner, subEvents] = await Promise.all([
    userRepository.findById(event.ownerId),
    subEventRepository.findMany({ eventId: event._id }, { sort: { date: 1, startTime: 1 } }),
  ]);
  const { title, type, startDate, endDate, venue, description } = event;
  const schedule = subEvents.map((item) => ({
    title: item.title, date: item.date, startTime: item.startTime, endTime: item.endTime, venue: item.venue,
  }));
  return { title, type, startDate, endDate, venue, description, hostName: owner?.name, schedule };
};

const canManage = (event: EventDocument, actor: AuthPrincipal): boolean =>
  hasEventPermission(resolveEventPermission(event, actor), 'EDIT');

export const eventService = {
  withPermission, createEvent, listEvents, updateEvent, deleteEvent, getSharedEvent, canManage,
};
