import { z } from 'zod';
import { BUDGET_CATEGORIES, PAYMENT_METHODS } from '../../constants';
import { fileUrl, moneyAmount, objectIdText, requiredText } from '../../shared/utils/validationShapes';

const thresholdsSchema = z
  .array(z.number().int().min(1).max(200))
  .min(1, 'Keep at least one alert')
  .max(6)
  .transform((thresholds) => [...new Set(thresholds)].sort((first, second) => first - second));

export const setBudgetSchema = z.object({
  totalBudget: moneyAmount,
  allocations: z
    .array(z.object({ category: z.enum(BUDGET_CATEGORIES), amount: moneyAmount }))
    .refine((items) => new Set(items.map(({ category }) => category)).size === items.length, 'List each category only once'),
  alertThresholds: thresholdsSchema.optional(),
});

export const suggestBudgetSchema = z.object({ totalBudget: z.coerce.number().min(0) });

export const logExpenseSchema = z.object({
  title: requiredText(150),
  amount: moneyAmount.refine((amount) => amount > 0, 'Enter an amount above zero'),
  category: z.enum(BUDGET_CATEGORIES),
  vendorId: objectIdText.nullish(),
  paymentMethod: z.enum(PAYMENT_METHODS),
  receipt: fileUrl.optional(),
  date: z.coerce.date(),
  /** Set when the planner confirms that a repeated expense is intentional. */
  allowDuplicate: z.boolean().default(false),
});

export const exportBudgetSchema = z.object({ format: z.enum(['pdf', 'csv']).default('pdf') });

export { thresholdsSchema };
export type SetBudgetInput = z.infer<typeof setBudgetSchema>;
export type LogExpenseInput = z.infer<typeof logExpenseSchema>;
