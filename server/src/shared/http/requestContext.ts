import type { Request } from 'express';
import type { EventDocument } from '../../modules/event/event.model';
import { notFound, unauthorized } from '../errors/appError';
import type { AuthPrincipal } from '../types/authPrincipal';

export const getActor = (request: Request): AuthPrincipal => {
  if (!request.user) throw unauthorized();
  return request.user;
};

/** The event loaded by the requireEventPermission middleware. */
export const getEvent = (request: Request): EventDocument => {
  if (!request.event) throw notFound('Event');
  return request.event;
};

export const getParam = (request: Request, name: string): string => String(request.params[name]);

/** Query values after the route's Zod schema has parsed them. */
export const getQuery = <TQuery>(request: Request): TQuery => request.query as TQuery;
