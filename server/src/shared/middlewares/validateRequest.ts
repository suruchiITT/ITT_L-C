import type { RequestHandler } from 'express';
import type { ZodErrorMap, ZodType } from 'zod';
import { AppError, badRequest } from '../errors/appError';

const objectIdPattern = /^[a-f\d]{24}$/i;

/** Replaces Zod's technical texts. A message written in the schema itself still wins. */
const readableMessage: ZodErrorMap = (issue) => {
  if (issue.input === undefined) return 'is required';
  return issue.code === 'invalid_type' && issue.expected === 'date' ? 'must be a date' : undefined;
};

const parseOrThrow = (schema: ZodType, value: unknown): unknown => {
  const result = schema.safeParse(value, { error: readableMessage });
  if (result.success) return result.data;
  const fieldErrors = result.error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
  throw new AppError(400, 'VALIDATION_ERROR', 'Some fields need your attention.', fieldErrors);
};

/** Every ":somethingId" in a route must be a real Mongo id. */
export const validateIdParams: RequestHandler = (request, _response, next) => {
  const invalidName = Object.keys(request.params).find(
    (name) => name.endsWith('Id') && !objectIdPattern.test(String(request.params[name])),
  );
  next(invalidName ? badRequest(`${invalidName} is not a valid id.`) : undefined);
};

export const validateBody =
  (schema: ZodType): RequestHandler =>
  (request, _response, next) => {
    request.body = parseOrThrow(schema, request.body ?? {});
    next();
  };

export const validateQuery =
  (schema: ZodType): RequestHandler =>
  (request, _response, next) => {
    // Express 5 exposes query as a read-only getter, so the parsed value is redefined.
    Object.defineProperty(request, 'query', { value: parseOrThrow(schema, request.query) });
    next();
  };
