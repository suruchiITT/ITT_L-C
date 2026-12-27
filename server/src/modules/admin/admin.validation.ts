import { z } from 'zod';
import { USER_ROLES } from '../../constants';
import { paginationShape } from '../../shared/utils/pagination';
import { optionalText, requiredText } from '../../shared/utils/validationShapes';
import { thresholdsSchema } from '../budget/budget.validation';

export const listUsersSchema = z.object({
  ...paginationShape,
  role: z.enum(USER_ROLES).optional(),
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  search: optionalText(100),
});

export const accountStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });

export const rejectVendorSchema = z.object({ reason: requiredText(500) });

export const auditLogsSchema = z.object({ ...paginationShape, resource: z.string().trim().toUpperCase().max(50).optional() });

const reminderDays = z.coerce.number().int().min(0).max(60);

export const systemConfigSchema = z.object({
  duplicateExpenseWindowHours: z.coerce.number().int().min(0).max(720),
  budgetAlertThresholds: thresholdsSchema,
  paymentReminderDays: reminderDays,
  taskReminderDays: reminderDays,
  rsvpReminderDays: reminderDays,
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
