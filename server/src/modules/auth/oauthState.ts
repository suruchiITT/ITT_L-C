import type { Request, Response } from 'express';
import { isProduction } from '../../config/env';
import { unauthorized } from '../../shared/errors/appError';
import { createRandomToken } from '../../shared/utils/tokenUtils';

const cookieName = 'oauthState';

/** The state is "ROLE.random". The random part proves the login started in this browser. */
export const createOAuthState = (request: Request, response: Response): string => {
  const role = request.query.role === 'VENDOR' ? 'VENDOR' : 'PLANNER';
  const state = `${role}.${createRandomToken(16)}`;
  response.cookie(cookieName, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 10 * 60 * 1000,
    path: '/api/auth/google',
  });
  return state;
};

const readStateCookie = (request: Request): string | undefined =>
  request.headers.cookie
    ?.split(';')
    .map((pair) => pair.trim().split('='))
    .find(([name]) => name === cookieName)?.[1];

export const verifyOAuthState = (request: Request): void => {
  const state = String(request.query.state ?? '');
  if (!state || state !== readStateCookie(request)) {
    throw unauthorized('The Google login could not be verified. Please try again.');
  }
};

export const readRoleFromState = (request: Request): 'PLANNER' | 'VENDOR' =>
  String(request.query.state).startsWith('VENDOR.') ? 'VENDOR' : 'PLANNER';
