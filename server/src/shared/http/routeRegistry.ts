import { Router, type RequestHandler } from 'express';
import type { ZodType } from 'zod';
import type { EventPermission, UserRole } from '../../constants';
import { authenticate, authorizeRoles } from '../middlewares/authenticate';
import { requireEventPermission } from '../middlewares/eventAccess';
import { receiveFile, type UploadKind } from '../middlewares/uploadFile';
import { validateBody, validateIdParams, validateQuery } from '../middlewares/validateRequest';

export interface RouteDefinition {
  method: 'get' | 'post' | 'put' | 'delete';
  path: string;
  summary: string;
  /** PUBLIC, any logged-in user, or only the listed roles. */
  access: 'PUBLIC' | 'AUTHENTICATED' | readonly UserRole[];
  /** Loads the event from :eventId and checks the caller's permission on it. */
  eventPermission?: EventPermission;
  body?: ZodType;
  query?: ZodType;
  upload?: UploadKind;
  before?: RequestHandler[];
  handler: RequestHandler;
}

export interface RegisteredRoute extends RouteDefinition {
  tag: string;
}

/** Every route ends up here, which is what the Swagger page is generated from. */
export const registeredRoutes: RegisteredRoute[] = [];

const accessMiddlewares = (access: RouteDefinition['access']): RequestHandler[] => {
  if (access === 'PUBLIC') return [];
  if (access === 'AUTHENTICATED') return [authenticate];
  return [authenticate, authorizeRoles(access)];
};

/** The checks run in a fixed order: who you are, then what you may touch, then the data. */
const buildMiddlewares = (route: RouteDefinition): RequestHandler[] => [
  ...(route.before ?? []),
  ...accessMiddlewares(route.access),
  validateIdParams,
  ...(route.eventPermission ? [requireEventPermission(route.eventPermission)] : []),
  ...(route.upload ? [receiveFile(route.upload)] : []),
  ...(route.body ? [validateBody(route.body)] : []),
  ...(route.query ? [validateQuery(route.query)] : []),
];

export const createModuleRouter = (tag: string, routes: RouteDefinition[]): Router => {
  const router = Router();
  routes.forEach((route) => {
    registeredRoutes.push({ ...route, tag });
    router[route.method](route.path, ...buildMiddlewares(route), route.handler);
  });
  return router;
};
