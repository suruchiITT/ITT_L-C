import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { MulterError } from 'multer';
import { logger } from '../../config/logger';
import { AppError, badRequest, conflict, notFound } from '../errors/appError';

interface HttpLikeError {
  status?: number;
  code?: number | string;
  keyValue?: Record<string, unknown>;
}

const duplicateKeyError = ({ keyValue }: HttpLikeError): AppError => {
  const fieldNames = Object.keys(keyValue ?? {}).filter((name) => !name.endsWith('Id'));
  return conflict(`This ${fieldNames.join(', ') || 'record'} is already in use.`, 'DUPLICATE');
};

/** Translates library errors into one consistent error type. */
const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;
  if (error instanceof MulterError) return badRequest(`Upload failed: ${error.message}.`);
  if (error instanceof mongoose.Error.ValidationError) return badRequest(error.message);
  if (error instanceof mongoose.Error.CastError) return badRequest(`${error.path} is not valid.`);

  const httpError = error as HttpLikeError;
  if (httpError?.code === 11000) return duplicateKeyError(httpError);
  if (httpError?.status === 413) return new AppError(413, 'TOO_LARGE', 'The request is too large.');
  if (httpError?.status === 400) return badRequest('The request body is not valid JSON.');
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side. Please try again.');
};

export const routeNotFound: RequestHandler = (request, _response, next) => {
  next(notFound(`${request.method} ${request.path}`));
};

// Express recognises an error handler by its four parameters, so "_next" must stay.
export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const appError = toAppError(error);
  if (appError.statusCode >= 500) {
    logger.error({ error, correlationId: request.id }, 'Unhandled request error');
  }
  response.status(appError.statusCode).json({
    error: { code: appError.code, message: appError.message, details: appError.details },
    correlationId: request.id,
  });
};
