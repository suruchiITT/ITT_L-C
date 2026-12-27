import { forbidden, ruleViolation } from '../../shared/errors/appError';
import { eventService } from '../event/event.service';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { daysBetween, formatDate } from '../../shared/utils/dateUtils';
import { notFound } from '../../shared/errors/appError';
import type { EventDocument } from '../event/event.model';
import { eventRepository } from '../event/event.repository';
import { notificationService } from '../notification/notification.service';
import type { GuestDocument } from './guest.model';
import { guestRepository } from './guest.repository';
import { guestService } from './guest.service';
import type { RsvpInput } from './guest.validation';
import { countSeats, seatingService } from './seating.service';

const answerText = { ATTENDING: 'is coming', DECLINED: 'cannot come', PENDING: 'has not decided yet' };

/** Guests answer only for themselves and before the deadline; planners can correct any answer. */
const assertMayAnswer = (event: EventDocument, actor: AuthPrincipal, guestId: string): void => {
  if (actor.role !== 'GUEST') {
    if (!eventService.canManage(event, actor)) throw forbidden();
    return;
  }
  if (actor.id !== guestId) throw forbidden('You can only answer your own invitation.');
  const lastDay = event.rsvpDeadline ?? event.startDate;
  if (daysBetween(lastDay, new Date()) > 0) {
    throw ruleViolation(`The time to answer ended on ${formatDate(lastDay)}. Please contact the host.`);
  }
};

const saveAnswer = async (guest: GuestDocument, input: RsvpInput): Promise<void> => {
  const isAttending = input.status === 'ATTENDING';
  if (isAttending && input.plusOnes > guest.plusOnes) {
    throw ruleViolation(`This invitation allows ${guest.plusOnes} extra guests.`);
  }
  guest.set({
    rsvpStatus: input.status,
    attendingPlusOnes: isAttending ? input.plusOnes : 0,
    mealPreference: input.mealPreference,
    dietaryNotes: input.dietaryNotes,
    respondedAt: new Date(),
  });
  await guest.save();
  await seatingService.releaseSeatIfOverfull(guest);
};

const submitRsvp = async (eventId: string, guestId: string, actor: AuthPrincipal, input: RsvpInput) => {
  const event = await eventRepository.findById(eventId);
  if (!event) throw notFound('Event');
  assertMayAnswer(event, actor, guestId);
  const guest = await guestService.findGuest(event, guestId);
  await saveAnswer(guest, input);

  if (actor.role === 'GUEST') {
    await notificationService.notify({
      userIds: notificationService.plannerIds(event), type: 'RSVP_RECEIVED',
      title: `${guest.name} ${answerText[input.status]}`, message: `New answer for ${event.title}.`, link: `/events/${event.id}/guests`,
    });
  }
  await guestService.recordChange(event, actor, 'RSVP_SAVED', `saved the answer: ${guest.name} ${answerText[input.status]}`);
  return guest;
};

const countByValue = (values: string[]): Record<string, number> =>
  values.reduce<Record<string, number>>((counts, value) => ({ ...counts, [value]: (counts[value] ?? 0) + 1 }), {});

const getRsvpSummary = async (event: EventDocument) => {
  const guests = await guestRepository.findMany({ eventId: event._id });
  const attendingGuests = guests.filter(({ rsvpStatus }) => rsvpStatus === 'ATTENDING');
  const respondedCount = guests.filter(({ rsvpStatus }) => rsvpStatus !== 'PENDING').length;
  return {
    totalInvited: guests.length,
    attending: attendingGuests.length,
    declined: guests.filter(({ rsvpStatus }) => rsvpStatus === 'DECLINED').length,
    pending: guests.length - respondedCount,
    plusOnes: attendingGuests.reduce((total, guest) => total + guest.attendingPlusOnes, 0),
    /** Guests plus the people they bring: the number the caterer needs. */
    expectedHeadcount: attendingGuests.reduce((total, guest) => total + countSeats(guest), 0),
    responseRate: guests.length ? Math.round((respondedCount / guests.length) * 100) : 0,
    mealPreferences: countByValue(attendingGuests.map(({ mealPreference }) => mealPreference ?? 'NOT_CHOSEN')),
    dietaryNotes: attendingGuests.flatMap(({ name, dietaryNotes }) => (dietaryNotes ? { name, dietaryNotes } : [])),
  };
};

export const rsvpService = { submitRsvp, getRsvpSummary };
