import type { RequestHandler } from 'express';
import { badRequest } from '../errors/appError';

const htmlTagPattern = /<\/?[a-z!][^>]*>/gi;
const untouchedFields = /password|token/i;

const isUnsafeKey = (key: string): boolean => key.startsWith('$') || key.includes('.');

const sanitizeEntry = ([key, value]: [string, unknown]): [string, unknown] => {
  if (isUnsafeKey(key)) throw badRequest(`"${key}" is not an allowed field name.`);
  return [key, untouchedFields.test(key) ? value : sanitizeValue(value)];
};

/** Removes HTML tags from text and rejects keys that Mongo would treat as operators. */
export const sanitizeValue = (value: unknown): unknown => {
  if (typeof value === 'string') return value.replace(htmlTagPattern, '');
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(sanitizeEntry));
  }
  return value;
};

export const sanitizeInput: RequestHandler = (request, _response, next) => {
  if (request.body !== undefined) request.body = sanitizeValue(request.body);
  next();
};
