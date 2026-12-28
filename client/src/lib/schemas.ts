import { z } from 'zod';

/** Small checks shared by the forms. The server repeats all of them. */
export const requiredText = (message: string, maximumLength = 200) => z.string().trim().min(1, message).max(maximumLength, 'This is too long');
export const optionalText = z.string().trim().transform((text) => text || undefined);
export const emailText = z.string().trim().pipe(z.email('Enter a valid email address'));
export const requiredDate = (message: string) => z.string().min(1, message);
export const moneyAmount = z.coerce.number('Enter a number').min(0, 'Enter zero or more');
export const positiveAmount = z.coerce.number('Enter a number').positive('Enter an amount above zero');
export const wholeNumber = (minimum: number, maximum: number) =>
  z.coerce.number('Enter a number').int('Use a whole number').min(minimum, `Use ${minimum} or more`).max(maximum, `Use ${maximum} or less`);
export const passwordHint = 'At least 8 characters with a capital letter, a small letter and a number';
export const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number');
export const phoneText = z.string().trim().regex(/^\+?[\d\s-]{7,18}$/, 'Enter a valid phone number');
export const optionalPhone = z.union([z.literal('').transform(() => undefined), phoneText]);
/** Splits "Jaipur, Udaipur" into separate names. */
export const commaList = z.string().transform((text) => text.split(',').map((part) => part.trim()).filter(Boolean));
