import type { EventPermission } from '../../constants';
import { badRequest, conflict } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import { notificationService } from '../notification/notification.service';
import { userRepository } from '../user/user.repository';
import { vendorRepository } from '../vendor/vendor.repository';
import type { EventDocument } from './event.model';
import type { CollaboratorInput } from './event.validation';

export interface EventMember {
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  kind: 'OWNER' | 'CO_PLANNER' | 'VENDOR';
  permission?: EventPermission;
}

const findPlannerByEmail = async (event: EventDocument, email: string) => {
  const user = await userRepository.findByEmail(email);
  if (user?.role !== 'PLANNER' || user.status !== 'ACTIVE') {
    throw badRequest('No planner account uses this email. Ask them to sign up as a planner, then invite them again.');
  }
  if (user._id.equals(event.ownerId)) throw conflict('This person already owns the event.');
  return user;
};

/** Inviting someone who is already a co-planner changes their permission. */
const saveCollaborator = async (event: EventDocument, actor: AuthPrincipal, input: CollaboratorInput) => {
  const user = await findPlannerByEmail(event, input.email);
  const others = event.collaborators.filter(({ userId }) => !userId.equals(user._id));
  event.set('collaborators', [...others, { userId: user._id, permission: input.permission }]);
  await event.save();

  await notificationService.notify({
    userIds: [user._id], type: 'EVENT_SHARED', title: `You can now help plan ${event.title}`,
    message: `${actor.name} gave you ${input.permission.toLowerCase()} access.`, link: `/events/${event.id}`,
  });
  await auditService.record(actor, {
    action: 'COLLABORATOR_SAVED', resource: 'EVENT', resourceId: event._id, eventId: event._id,
    details: `${actor.name} gave ${user.name} ${input.permission.toLowerCase()} access`,
  });
  return listMembers(event);
};

const removeCollaborator = async (event: EventDocument, actor: AuthPrincipal, removedUserId: string) => {
  event.set('collaborators', event.collaborators.filter(({ userId }) => String(userId) !== removedUserId));
  await event.save();
  await auditService.record(actor, {
    action: 'COLLABORATOR_REMOVED', resource: 'EVENT', resourceId: event._id, eventId: event._id, details: `${actor.name} removed a co-planner`,
  });
  return listMembers(event);
};

const listPlanners = async (event: EventDocument): Promise<EventMember[]> => {
  const permissionByUser = new Map(event.collaborators.map(({ userId, permission }) => [String(userId), permission]));
  const users = await userRepository.findMany({ _id: { $in: [event.ownerId, ...permissionByUser.keys()] } } as never);
  const ownerFirst = users.sort((first, second) => Number(second._id.equals(event.ownerId)) - Number(first._id.equals(event.ownerId)));
  return ownerFirst.map(({ _id, id, name, email, avatarUrl }) => {
    const kind = _id.equals(event.ownerId) ? 'OWNER' : 'CO_PLANNER';
    return { userId: id, name, email, avatarUrl, kind, permission: permissionByUser.get(id) ?? 'ADMIN' };
  });
};

const listBookedVendors = async (event: EventDocument): Promise<EventMember[]> => {
  const bookings = await bookingRepository.findMany({ eventId: event._id, status: { $ne: 'CANCELLED' } });
  const vendors = await vendorRepository.findMany({ _id: { $in: bookings.map(({ vendorId }) => vendorId) } });
  return vendors.map(({ userId, businessName }) => ({ userId: String(userId), name: businessName, kind: 'VENDOR' }));
};

/** Everyone who can be given a task or added to a chat for this event. */
const listMembers = async (event: EventDocument): Promise<EventMember[]> => {
  const [planners, vendors] = await Promise.all([listPlanners(event), listBookedVendors(event)]);
  return [...planners, ...vendors];
};

const assertMembers = async (event: EventDocument, userIds: string[]): Promise<void> => {
  const memberIds = new Set((await listMembers(event)).map(({ userId }) => userId));
  if (!userIds.every((userId) => memberIds.has(userId))) {
    throw badRequest('Choose people who are part of this event.');
  }
};

export const collaboratorService = { saveCollaborator, removeCollaborator, listMembers, assertMembers };
