import { conflict, notFound } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { createRandomToken } from '../../shared/utils/tokenUtils';
import { auditService } from '../audit/audit.service';
import type { EventDocument } from '../event/event.model';
import type { GuestDocument } from './guest.model';
import { guestRepository } from './guest.repository';
import type { GuestInput, GuestSegment } from './guest.validation';
import { buildGuestFilter } from './guestFilter';
import { seatingService } from './seating.service';

const findGuest = async (event: EventDocument, guestId: string): Promise<GuestDocument> => {
  const guest = await guestRepository.findOne({ _id: guestId, eventId: event._id } as never);
  if (!guest) throw notFound('Guest');
  return guest;
};

const assertEmailIsFree = async (event: EventDocument, email?: string, guestId?: string): Promise<void> => {
  if (!email) return;
  const isTaken = await guestRepository.exists({ eventId: event._id, email, _id: { $ne: guestId } } as never);
  if (isTaken) throw conflict('Another guest of this event already uses this email.', 'GUEST_EMAIL_TAKEN');
};

const recordChange = (event: EventDocument, actor: AuthPrincipal, action: string, details: string) => {
  realtimeGateway.announceEventChange(event._id, 'GUESTS');
  return auditService.record(actor, { action, resource: 'GUEST', eventId: event._id, details: `${actor.name} ${details}` });
};

const listGuests = (event: EventDocument, segment: GuestSegment) =>
  guestRepository.findMany(buildGuestFilter(event._id, segment), { sort: { name: 1 } });

const addGuest = async (event: EventDocument, actor: AuthPrincipal, input: GuestInput) => {
  await assertEmailIsFree(event, input.email);
  const guest = await guestRepository.create({ ...input, eventId: event._id, invitationToken: createRandomToken() });
  await recordChange(event, actor, 'GUEST_ADDED', `added ${guest.name} to the guest list`);
  // Read again, because the freshly created record still contains the private invitation token.
  return findGuest(event, guest.id);
};

const updateGuest = async (event: EventDocument, actor: AuthPrincipal, guestId: string, input: GuestInput) => {
  const guest = await findGuest(event, guestId);
  await assertEmailIsFree(event, input.email, guestId);
  // A missing email or phone in the form means the planner cleared it.
  guest.set({ ...input, email: input.email, phone: input.phone });
  await guest.save();
  await seatingService.releaseSeatIfOverfull(guest);
  await recordChange(event, actor, 'GUEST_UPDATED', `updated ${guest.name}`);
  return findGuest(event, guestId);
};

const deleteGuest = async (event: EventDocument, actor: AuthPrincipal, guestId: string): Promise<void> => {
  const guest = await findGuest(event, guestId);
  await guestRepository.deleteById(guest._id);
  await recordChange(event, actor, 'GUEST_REMOVED', `removed ${guest.name} from the guest list`);
};

/** The private link lets the planner invite someone by phone message instead of email. */
const getInvitationLink = async (event: EventDocument, guestId: string) => {
  const [guest] = await guestRepository.findWithInvitationTokens(event._id, [guestId]);
  if (!guest) throw notFound('Guest');
  return { path: `/invitation/${guest.invitationToken}` };
};

export const guestService = { findGuest, listGuests, addGuest, updateGuest, deleteGuest, getInvitationLink, recordChange };
