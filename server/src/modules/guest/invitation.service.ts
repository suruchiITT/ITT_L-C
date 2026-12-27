import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { badRequest } from '../../shared/errors/appError';
import { renderEmail } from '../../shared/email/emailLayout';
import { emailService } from '../../shared/email/emailService';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { formatDate } from '../../shared/utils/dateUtils';
import { processInBatches, runInBackground } from '../../shared/utils/runInBackground';
import { fillTokens } from '../../shared/utils/textUtils';
import type { EventDocument, InvitationDesign } from '../event/event.model';
import { guestRepository } from './guest.repository';
import type { GuestDocument } from './guest.model';
import { guestService } from './guest.service';
import type { InvitationDesignInput } from './guest.validation';
import { findInvitationTemplate, invitationTemplates } from './invitationTemplates';

const emailsAtOnce = 5;

const getDesign = (event: EventDocument): InvitationDesign => {
  if (event.invitation?.templateKey) return event.invitation;
  const { templateKey, subject, heading, message } = findInvitationTemplate();
  return { templateKey, subject, heading, message };
};

const getInvitation = (event: EventDocument) => ({ design: getDesign(event), templates: invitationTemplates });

const saveInvitation = async (event: EventDocument, actor: AuthPrincipal, design: InvitationDesignInput) => {
  await event.set({ invitation: design }).save();
  await guestService.recordChange(event, actor, 'INVITATION_SAVED', 'updated the invitation');
  return getInvitation(event);
};

const eventDates = ({ startDate, endDate }: EventDocument): string => {
  const [firstDay, lastDay] = [formatDate(startDate), formatDate(endDate)];
  return firstDay === lastDay ? firstDay : `${firstDay} to ${lastDay}`;
};

const personalize = (event: EventDocument, guestName: string) => {
  const design = getDesign(event);
  const values = { guestName, eventTitle: event.title, eventDate: eventDates(event), venue: event.venue };
  return {
    subject: fillTokens(design.subject, values),
    heading: fillTokens(design.heading, values),
    message: fillTokens(design.message, values),
    accentColor: findInvitationTemplate(design.templateKey).accentColor,
  };
};

const sendInvitationEmail = async (event: EventDocument, guest: GuestDocument): Promise<void> => {
  const { subject, heading, message, accentColor } = personalize(event, guest.name);
  const action = { label: 'Reply to this invitation', url: `${env.CLIENT_URL}/invitation/${guest.invitationToken}` };
  try {
    await emailService.send({ to: guest.email as string, subject, html: renderEmail({ heading, paragraphs: [message], action, accentColor }) });
    // Only set after a successful send, so the guest list shows who really was invited.
    await guestRepository.updateById(guest._id, { invitationSentAt: new Date() });
  } catch (error) {
    logger.error({ error, guestId: guest.id }, 'Could not send invitation');
  }
};

const sendInvitations = async (event: EventDocument, actor: AuthPrincipal, guestIds?: string[]) => {
  const guests = await guestRepository.findWithInvitationTokens(event._id, guestIds);
  const recipients = guests.filter((guest) => guest.email && (guestIds || !guest.invitationSentAt));
  if (recipients.length === 0) throw badRequest('There is nobody to invite. Check that the guests have an email address.');

  runInBackground('send invitations', () =>
    processInBatches(recipients, emailsAtOnce, (guest) => sendInvitationEmail(event, guest)),
  );
  await guestService.recordChange(event, actor, 'INVITATIONS_SENT', `sent ${recipients.length} invitations`);
  return { queuedCount: recipients.length, withoutEmailCount: guests.filter(({ email }) => !email).length };
};

export const invitationService = { getInvitation, saveInvitation, sendInvitations, personalize };
