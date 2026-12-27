import { createModuleRouter } from '../../shared/http/routeRegistry';
import { credentialLimiter } from '../../shared/middlewares/rateLimiters';
import * as controller from './auth.controller';
import * as schemas from './auth.validation';

const registeredRoles = ['SUPER_ADMIN', 'PLANNER', 'VENDOR'] as const;

export const authRouter = createModuleRouter('Authentication', [
  { method: 'post', path: '/auth/register', summary: 'Register a planner or vendor', access: 'PUBLIC', before: [credentialLimiter], body: schemas.registerSchema, handler: controller.registerUser },
  { method: 'post', path: '/auth/login', summary: 'Log in with email and password', access: 'PUBLIC', before: [credentialLimiter], body: schemas.loginSchema, handler: controller.loginUser },
  { method: 'post', path: '/auth/guest-login', summary: 'Log in with an invitation link', access: 'PUBLIC', before: [credentialLimiter], body: schemas.guestLoginSchema, handler: controller.loginGuest },
  { method: 'post', path: '/auth/refresh', summary: 'Swap a refresh token for new tokens', access: 'PUBLIC', body: schemas.refreshTokenSchema, handler: controller.refreshTokens },
  { method: 'post', path: '/auth/logout', summary: 'End the session', access: 'PUBLIC', body: schemas.refreshTokenSchema, handler: controller.logoutUser },
  { method: 'post', path: '/auth/forgot-password', summary: 'Email a password reset code', access: 'PUBLIC', before: [credentialLimiter], body: schemas.forgotPasswordSchema, handler: controller.forgotPassword },
  { method: 'post', path: '/auth/reset-password', summary: 'Set a new password with the code', access: 'PUBLIC', before: [credentialLimiter], body: schemas.resetPasswordSchema, handler: controller.changeForgottenPassword },
  { method: 'get', path: '/auth/profile', summary: 'Get the logged-in profile', access: 'AUTHENTICATED', handler: controller.getProfile },
  { method: 'put', path: '/auth/profile', summary: 'Update the logged-in profile', access: registeredRoles, body: schemas.updateProfileSchema, handler: controller.updateProfile },
  { method: 'get', path: '/auth/options', summary: 'List the available login methods', access: 'PUBLIC', handler: controller.getLoginOptions },
  { method: 'get', path: '/auth/google', summary: 'Start Google login', access: 'PUBLIC', handler: controller.startGoogleLogin },
  { method: 'get', path: '/auth/google/callback', summary: 'Finish Google login', access: 'PUBLIC', handler: controller.finishGoogleLogin },
]);
