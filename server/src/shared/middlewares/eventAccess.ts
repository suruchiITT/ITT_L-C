import type { RequestHandler } from 'express';
import { EVENT_PERMISSIONS, type EventPermission } from '../../constants';
import type { EventRecord } from '../../modules/event/event.model';
import { eventRepository } from '../../modules/event/event.repository';
import { forbidden, notFound } from '../errors/appError';
import type { AuthPrincipal } from '../types/authPrincipal';

/** The owner and platform admins have full access; co-planners have what they were given. */
export const resolveEventPermission = (
  event: Pick<EventRecord, 'ownerId' | 'collaborators'>,
  actor: AuthPrincipal,
): EventPermission | null => {
  if (actor.role === 'SUPER_ADMIN' || String(event.ownerId) === actor.id) return 'ADMIN';
  const collaborator = event.collaborators.find(({ userId }) => String(userId) === actor.id);
  return collaborator?.permission ?? null;
};

export const hasEventPermission = (granted: EventPermission | null, required: EventPermission): boolean =>
  granted !== null && EVENT_PERMISSIONS.indexOf(granted) >= EVENT_PERMISSIONS.indexOf(required);

export const requireEventPermission =
  (required: EventPermission): RequestHandler =>
  async (request, _response, next) => {
    const event = await eventRepository.findById(String(request.params.eventId));
    if (!event) throw notFound('Event');

    const granted = request.user ? resolveEventPermission(event, request.user) : null;
    if (!hasEventPermission(granted, required)) {
      throw forbidden(`You need ${required} access to this event.`);
    }
    request.event = event;
    next();
  };
