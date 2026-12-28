import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import {
  DEFAULT_BUDGET_THRESHOLDS,
  EVENT_PERMISSIONS,
  EVENT_STATUSES,
  EVENT_TYPES,
  type EventPermission,
  type EventStatus,
  type EventType,
} from '../../constants';

export interface CollaboratorRecord {
  userId: Types.ObjectId;
  permission: EventPermission;
}

export interface EmergencyContactRecord {
  name: string;
  role: string;
  phone: string;
}

export interface InvitationDesign {
  templateKey: string;
  subject: string;
  heading: string;
  message: string;
}

export interface EventRecord {
  _id: Types.ObjectId;
  title: string;
  type: EventType;
  subType?: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  venue: string;
  ownerId: Types.ObjectId;
  collaborators: CollaboratorRecord[];
  status: EventStatus;
  totalBudget: number;
  budgetAlertThresholds: number[];
  /** Highest alert already sent, so the same threshold is not announced twice. */
  lastBudgetAlert: number;
  guestCountEstimate: number;
  rsvpDeadline?: Date | null;
  shareCode: string;
  emergencyContacts: EmergencyContactRecord[];
  invitation?: InvitationDesign;
  createdAt: Date;
  updatedAt: Date;
}

const collaboratorSchema = new Schema<CollaboratorRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    permission: { type: String, enum: EVENT_PERMISSIONS, required: true },
  },
  { _id: false },
);

const emergencyContactSchema = new Schema<EmergencyContactRecord>(
  { name: { type: String, required: true }, role: { type: String, required: true }, phone: { type: String, required: true } },
  { _id: false },
);

const invitationSchema = new Schema<InvitationDesign>(
  { templateKey: String, subject: String, heading: String, message: String },
  { _id: false },
);

const eventSchema = new Schema<EventRecord>(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: EVENT_TYPES, required: true },
    subType: String,
    description: String,
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    venue: { type: String, required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    collaborators: { type: [collaboratorSchema], default: [] },
    status: { type: String, enum: EVENT_STATUSES, default: 'PLANNING' },
    totalBudget: { type: Number, default: 0, min: 0 },
    budgetAlertThresholds: { type: [Number], default: DEFAULT_BUDGET_THRESHOLDS },
    lastBudgetAlert: { type: Number, default: 0 },
    guestCountEstimate: { type: Number, default: 0, min: 0 },
    rsvpDeadline: { type: Date, default: null },
    shareCode: { type: String, required: true, unique: true },
    emergencyContacts: { type: [emergencyContactSchema], default: [] },
    invitation: invitationSchema,
  },
  { timestamps: true },
);

eventSchema.index({ ownerId: 1, status: 1 });
eventSchema.index({ 'collaborators.userId': 1 });
eventSchema.index({ startDate: 1 });

export type EventDocument = HydratedDocument<EventRecord>;
export const EventModel = model<EventRecord>('Event', eventSchema);
