import type { NextFunction, Request, Response } from 'express';
import passport from 'passport';
import { env, isGoogleLoginEnabled } from '../../config/env';
import { logger } from '../../config/logger';
import { notFound } from '../../shared/errors/appError';
import { getActor } from '../../shared/http/requestContext';
import type { UserDocument } from '../user/user.model';
import { authService } from './auth.service';
import { createOAuthState, verifyOAuthState } from './oauthState';
import { requestPasswordReset, resetPassword } from './passwordReset.service';
import { endSession, refreshSession, startSession } from './session.service';

export const registerUser = async (request: Request, response: Response) => {
  response.status(201).json(await authService.register(request.body));
};

export const loginUser = async (request: Request, response: Response) => {
  response.json(await authService.login(request.body));
};

export const loginGuest = async (request: Request, response: Response) => {
  response.json(await authService.loginGuest(request.body.invitationToken));
};

export const refreshTokens = async (request: Request, response: Response) => {
  response.json(await refreshSession(request.body.refreshToken));
};

export const logoutUser = async (request: Request, response: Response) => {
  await endSession(request.body.refreshToken);
  response.json({ message: 'You have been logged out.' });
};

export const getProfile = async (request: Request, response: Response) => {
  response.json(await authService.getProfile(getActor(request)));
};

export const updateProfile = async (request: Request, response: Response) => {
  response.json(await authService.updateProfile(getActor(request), request.body));
};

export const forgotPassword = async (request: Request, response: Response) => {
  response.json(await requestPasswordReset(request.body.email));
};

export const changeForgottenPassword = async (request: Request, response: Response) => {
  response.json(await resetPassword(request.body));
};

export const getLoginOptions = (_request: Request, response: Response) => {
  response.json({ isGoogleLoginEnabled });
};

export const startGoogleLogin = (request: Request, response: Response, next: NextFunction) => {
  if (!isGoogleLoginEnabled) throw notFound('Google login');
  const state = createOAuthState(request, response);
  passport.authenticate('google', { scope: ['profile', 'email'], session: false, state })(request, response, next);
};

const redirectAfterGoogleLogin = async (response: Response, user: UserDocument | false | null) => {
  if (!user || user.status !== 'ACTIVE') return response.redirect(`${env.CLIENT_URL}/login?error=google`);
  const { refreshToken } = await startSession(user);
  // The part after "#" is never sent to a server, and the client swaps this token at once.
  return response.redirect(`${env.CLIENT_URL}/oauth/callback#refreshToken=${refreshToken}`);
};

export const finishGoogleLogin = (request: Request, response: Response, next: NextFunction) => {
  if (!isGoogleLoginEnabled) throw notFound('Google login');
  verifyOAuthState(request);
  const handleResult = (error: unknown, user: UserDocument | false | null) => {
    if (error) logger.warn({ error }, 'Google login failed');
    redirectAfterGoogleLogin(response, error ? null : user).catch(next);
  };
  passport.authenticate('google', { session: false }, handleResult)(request, response, next);
};
