import { z } from 'zod';
import { GUEST_SIDES, MEAL_PREFERENCES, PRIORITIES, RSVP_STATUSES } from '../../constants';
import { emailText, objectIdText, optionalText, phoneText, requiredText } from '../../shared/utils/validationShapes';
import { invitationTemplateKeys } from './invitationTemplates';

// Forms and spreadsheets send "" for an empty cell, which means "no value".
const blankToUndefined = (value: unknown) => (typeof value === 'string' && value.trim() === '' ? undefined : value);
const optionalField = <TSchema extends z.ZodType>(schema: TSchema) => z.preprocess(blankToUndefined, schema.optional());
const upperCased = (value: unknown) => (typeof value === 'string' ? value.trim().toUpperCase() || undefined : value);

export const guestSchema = z.object({
  name: requiredText(100),
  email: optionalField(emailText),
  phone: optionalField(phoneText),
  side: z.preprocess(upperCased, z.enum(GUEST_SIDES).default('BOTH')),
  group: optionalText(100),
  priority: z.preprocess(upperCased, z.enum(PRIORITIES).default('MEDIUM')),
  plusOnes: z.preprocess(blankToUndefined, z.coerce.number().int().min(0).max(20).default(0)),
});

export const rsvpSchema = z.object({
  status: z.enum(RSVP_STATUSES),
  mealPreference: z.enum(MEAL_PREFERENCES).optional(),
  dietaryNotes: optionalText(500),
  plusOnes: z.coerce.number().int().min(0).max(20).default(0),
});

const segmentShape = {
  side: z.enum(GUEST_SIDES).optional(),
  group: optionalText(100),
  priority: z.enum(PRIORITIES).optional(),
  rsvpStatus: z.enum(RSVP_STATUSES).optional(),
};

export const listGuestsSchema = z.object({ ...segmentShape, search: optionalText(100) });

export const invitationDesignSchema = z.object({
  templateKey: z.enum(invitationTemplateKeys),
  subject: requiredText(150),
  heading: requiredText(150),
  message: requiredText(3000),
});

export const sendInvitationsSchema = z.object({
  /** Leave out to invite every guest who has not been invited yet. */
  guestIds: z.array(objectIdText).min(1).max(2000).optional(),
});

export const broadcastSchema = z.object({
  subject: requiredText(150),
  message: requiredText(3000),
  segment: z.object(segmentShape).default({}),
});

export const seatingTableSchema = z.object({
  name: requiredText(60),
  capacity: z.coerce.number().int().min(1).max(100),
});

export const assignSeatSchema = z.object({ guestId: objectIdText, tableId: objectIdText.nullable() });

export type GuestInput = z.infer<typeof guestSchema>;
export type RsvpInput = z.infer<typeof rsvpSchema>;
export type GuestSegment = z.infer<typeof listGuestsSchema>;
export type InvitationDesignInput = z.infer<typeof invitationDesignSchema>;
export type BroadcastInput = z.infer<typeof broadcastSchema>;
export type SeatingTableInput = z.infer<typeof seatingTableSchema>;
