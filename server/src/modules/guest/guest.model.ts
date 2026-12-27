import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import {
  GUEST_SIDES,
  type GuestPriority,
  type GuestSide,
  MEAL_PREFERENCES,
  type MealPreference,
  PRIORITIES,
  RSVP_STATUSES,
  type RsvpStatus,
} from '../../constants';

export interface GuestRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  side: GuestSide;
  group?: string;
  priority: GuestPriority;
  /** How many extra people the planner allows this guest to bring. */
  plusOnes: number;
  rsvpStatus: RsvpStatus;
  /** How many extra people the guest said they will bring. */
  attendingPlusOnes: number;
  mealPreference?: MealPreference;
  dietaryNotes?: string;
  respondedAt?: Date;
  tableId: Types.ObjectId | null;
  invitationToken: string;
  invitationSentAt?: Date;
}

const guestSchema = new Schema<GuestRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    phone: String,
    side: { type: String, enum: GUEST_SIDES, default: 'BOTH' },
    group: String,
    priority: { type: String, enum: PRIORITIES, default: 'MEDIUM' },
    plusOnes: { type: Number, default: 0, min: 0, max: 20 },
    rsvpStatus: { type: String, enum: RSVP_STATUSES, default: 'PENDING' },
    attendingPlusOnes: { type: Number, default: 0, min: 0 },
    mealPreference: { type: String, enum: MEAL_PREFERENCES },
    dietaryNotes: String,
    respondedAt: Date,
    tableId: { type: Schema.Types.ObjectId, ref: 'SeatingTable', default: null },
    // The token logs a guest in, so it is only read when an invitation link is built.
    invitationToken: { type: String, required: true, unique: true, select: false },
    invitationSentAt: Date,
  },
  { timestamps: true },
);

// One email per event, but any number of guests may have no email at all.
guestSchema.index(
  { eventId: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } },
);
guestSchema.index({ eventId: 1, rsvpStatus: 1 });

export type GuestDocument = HydratedDocument<GuestRecord>;
export const GuestModel = model<GuestRecord>('Guest', guestSchema);
