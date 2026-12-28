import { z } from 'zod';
import {
  BUDGET_CATEGORIES,
  EVENT_PERMISSIONS,
  EVENT_STATUSES,
  EVENT_TYPES,
  SCHEDULE_ITEM_STATUSES,
  TASK_PRIORITIES,
} from '../../constants';
import {
  emailText,
  moneyAmount,
  optionalText,
  phoneText,
  requiredText,
  timeText,
} from '../../shared/utils/validationShapes';

export const createEventSchema = z.object({
  title: requiredText(150),
  type: z.enum(EVENT_TYPES),
  subType: z.string().trim().toUpperCase().max(50).optional(),
  description: optionalText(2000),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  venue: requiredText(200),
  totalBudget: moneyAmount.default(0),
  guestCountEstimate: z.coerce.number().int().min(0).max(100_000).default(0),
  rsvpDeadline: z.coerce.date().nullish(),
  includeTemplateSubEvents: z.boolean().default(false),
});

const emergencyContactSchema = z.object({ name: requiredText(100), role: requiredText(100), phone: phoneText });

export const updateEventSchema = z.object({
  title: requiredText(150).optional(),
  description: optionalText(2000),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  venue: requiredText(200).optional(),
  guestCountEstimate: z.coerce.number().int().min(0).max(100_000).optional(),
  rsvpDeadline: z.coerce.date().nullish(),
  status: z.enum(EVENT_STATUSES).optional(),
  emergencyContacts: z.array(emergencyContactSchema).max(20).optional(),
});

export const listEventsSchema = z.object({ status: z.enum(EVENT_STATUSES).optional() });

export const collaboratorSchema = z.object({ email: emailText, permission: z.enum(EVENT_PERMISSIONS) });

export const subEventSchema = z.object({
  title: requiredText(150),
  date: z.coerce.date(),
  startTime: timeText,
  endTime: timeText,
  venue: optionalText(200),
  description: optionalText(1000),
});

export const scheduleItemSchema = z.object({
  title: requiredText(150),
  startTime: timeText,
  responsiblePerson: optionalText(100),
  status: z.enum(SCHEDULE_ITEM_STATUSES).default('PENDING'),
});

export const eventTemplateSchema = z.object({
  name: requiredText(100),
  type: z.enum(EVENT_TYPES),
  subType: z.string().trim().toUpperCase().max(50).optional(),
  subEvents: z
    .array(z.object({ title: requiredText(), dayOffset: z.number().int().min(0).max(30), startTime: timeText, endTime: timeText }))
    .max(20)
    .default([]),
  checklist: z
    .array(z.object({ title: requiredText(), daysBefore: z.number().int().min(0).max(730), priority: z.enum(TASK_PRIORITIES) }))
    .max(100)
    .default([]),
  budgetSplits: z
    .array(z.object({ category: z.enum(BUDGET_CATEGORIES), percentage: z.number().min(0).max(100) }))
    .refine((splits) => splits.reduce((total, { percentage }) => total + percentage, 0) <= 100, 'Budget splits cannot add up to more than 100%')
    .default([]),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type CollaboratorInput = z.infer<typeof collaboratorSchema>;
export type SubEventInput = z.infer<typeof subEventSchema>;
export type ScheduleItemInput = z.infer<typeof scheduleItemSchema>;
export type EventTemplateInput = z.infer<typeof eventTemplateSchema>;
