import { rateLimit } from 'express-rate-limit';
import { isTestEnvironment } from '../../config/env';
import { AppError } from '../errors/appError';

const createLimiter = (windowMinutes: number, limit: number) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTestEnvironment,
    handler: (_request, _response, next) =>
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many requests. Please wait and try again.')),
  });

export const apiLimiter = createLimiter(1, 300);

/** Stricter limit for login, registration and password recovery. */
export const credentialLimiter = createLimiter(15, 30);
