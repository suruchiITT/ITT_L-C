import { z } from 'zod';

/** Small Zod pieces reused by several modules. */
export const objectIdText = z.string().regex(/^[a-f\d]{24}$/i, 'is not a valid id');

export const requiredText = (maximumLength = 200) => z.string().trim().min(1, 'is required').max(maximumLength);

export const optionalText = (maximumLength = 1000) => z.string().trim().max(maximumLength).optional();

export const emailText = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const phoneText = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{7,18}$/, 'Enter a valid phone number');

export const timeText = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use the 24-hour format HH:mm');

export const moneyAmount = z.coerce.number().min(0).max(10_000_000_000);

/** Only accept links that a browser will open as a file or page, never "javascript:" links. */
export const fileUrl = z
  .string()
  .max(2000)
  .regex(/^(https?:\/\/|\/uploads\/)/, 'must be an uploaded file or a web link');
