import type { NextFunction, Request, RequestHandler, Response } from 'express';
import passport from 'passport';
import type { UserRole } from '../../constants';
import { forbidden, unauthorized } from '../errors/appError';

/** Verifies the bearer token and puts the logged-in person on request.user. */
export const authenticate: RequestHandler = (request: Request, response: Response, next: NextFunction) => {
  const handleResult = (error: unknown, user: Express.User | false | null) => {
    if (error) return next(error);
    if (!user) return next(unauthorized('Your session has expired. Please log in again.'));
    request.user = user;
    return next();
  };
  passport.authenticate('jwt', { session: false }, handleResult)(request, response, next);
};

export const authorizeRoles =
  (allowedRoles: readonly UserRole[]): RequestHandler =>
  (request, _response, next) => {
    const isAllowed = request.user && allowedRoles.includes(request.user.role);
    next(isAllowed ? undefined : forbidden());
  };
