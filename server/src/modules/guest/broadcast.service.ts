import { badRequest } from '../../shared/errors/appError';
import { renderEmail } from '../../shared/email/emailLayout';
import { emailService } from '../../shared/email/emailService';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { processInBatches, runInBackground } from '../../shared/utils/runInBackground';
import type { EventDocument } from '../event/event.model';
import type { GuestDocument } from './guest.model';
import { broadcastRepository, guestRepository } from './guest.repository';
import { guestService } from './guest.service';
import type { BroadcastInput } from './guest.validation';
import { buildGuestFilter } from './guestFilter';

const emailUpdate = (event: EventDocument, { subject, message }: BroadcastInput) => async (guest: GuestDocument): Promise<void> => {
  const html = renderEmail({ heading: subject, paragraphs: [`Dear ${guest.name},`, message, `From the hosts of ${event.title}`] });
  await emailService.send({ to: guest.email as string, subject, html });
};

/** Guests see the update on their invitation page; those with an email also receive it there. */
const sendBroadcast = async (event: EventDocument, actor: AuthPrincipal, input: BroadcastInput) => {
  const guests = await guestRepository.findMany(buildGuestFilter(event._id, input.segment));
  if (guests.length === 0) throw badRequest('No guests match this selection.');
  const broadcast = await broadcastRepository.create({
    eventId: event._id, subject: input.subject, message: input.message, recipientIds: guests.map(({ _id }) => _id),
  });
  const guestsWithEmail = guests.filter(({ email }) => email);
  runInBackground('guest update emails', () => processInBatches(guestsWithEmail, 5, emailUpdate(event, input)));
  await guestService.recordChange(event, actor, 'BROADCAST_SENT', `sent "${input.subject}" to ${guests.length} guests`);
  return broadcast;
};

const listBroadcasts = (event: EventDocument) => broadcastRepository.findMany({ eventId: event._id });

const listForGuest = (guest: GuestDocument) =>
  broadcastRepository.findMany({ eventId: guest.eventId, recipientIds: guest._id } as never);

export const broadcastService = { sendBroadcast, listBroadcasts, listForGuest };
