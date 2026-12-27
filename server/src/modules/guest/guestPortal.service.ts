import { notFound } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { eventRepository, subEventRepository } from '../event/event.repository';
import { broadcastService } from './broadcast.service';
import { guestRepository, seatingTableRepository } from './guest.repository';
import { invitationService } from './invitation.service';

/** Everything a guest may see after opening their invitation link, and nothing more. */
export const getGuestPortal = async (actor: AuthPrincipal) => {
  const [guest, event] = await Promise.all([
    guestRepository.findById(actor.id),
    eventRepository.findById(actor.eventId),
  ]);
  if (!guest || !event) throw notFound('Invitation');

  const [subEvents, table, updates] = await Promise.all([
    subEventRepository.findMany({ eventId: event._id }, { sort: { date: 1, startTime: 1 } }),
    guest.tableId ? seatingTableRepository.findById(guest.tableId) : null,
    broadcastService.listForGuest(guest),
  ]);
  const { title, startDate, endDate, venue, rsvpDeadline } = event;
  return {
    guest,
    event: { id: event.id as string, title, startDate, endDate, venue, rsvpDeadline },
    invitation: invitationService.personalize(event, guest.name),
    schedule: subEvents.map((item) => ({
      id: item.id as string, title: item.title, date: item.date, startTime: item.startTime, endTime: item.endTime, venue: item.venue,
    })),
    tableName: table?.name ?? null,
    updates: updates.map(({ id, subject, message, createdAt }) => ({ id: id as string, subject, message, createdAt })),
  };
};
