import { z } from 'zod';
import { BOOKING_STATUSES, PAYMENT_METHODS } from '../../constants';
import { fileUrl, moneyAmount, objectIdText, optionalText, requiredText } from '../../shared/utils/validationShapes';

export const createBookingSchema = z.object({
  vendorId: objectIdText,
  subEventId: objectIdText.nullish(),
  package: optionalText(100),
  message: optionalText(2000),
  requestedDate: z.coerce.date(),
});

export const offerSchema = z.object({
  amount: moneyAmount.refine((amount) => amount > 0, 'Enter an amount above zero'),
  note: optionalText(1000),
});

export const confirmBookingSchema = z.object({
  milestones: z
    .array(z.object({ title: requiredText(100), amount: moneyAmount, dueDate: z.coerce.date() }))
    .max(12)
    .optional(),
});

export const contractSchema = z.object({ contractUrl: fileUrl });

export const payMilestoneSchema = z.object({
  paymentMethod: z.enum(PAYMENT_METHODS),
  reference: optionalText(100),
});

export const cancelBookingSchema = z.object({ reason: requiredText(500) });

export const checkInSchema = z.object({ isCheckedIn: z.boolean() });

export const listBookingsSchema = z.object({ status: z.enum(BOOKING_STATUSES).optional() });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type OfferInput = z.infer<typeof offerSchema>;
export type ConfirmBookingInput = z.infer<typeof confirmBookingSchema>;
export type PayMilestoneInput = z.infer<typeof payMilestoneSchema>;
