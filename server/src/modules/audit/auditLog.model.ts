import { model, Schema, type Types } from 'mongoose';

/** Who did what. Entries with an eventId also make up that event's activity feed. */
export interface AuditLogRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId | null;
  userName: string;
  action: string;
  resource: string;
  resourceId: Types.ObjectId | null;
  eventId: Types.ObjectId | null;
  details: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogRecord>(
  {
    userId: { type: Schema.Types.ObjectId, default: null },
    userName: { type: String, required: true },
    action: { type: String, required: true },
    resource: { type: String, required: true },
    resourceId: { type: Schema.Types.ObjectId, default: null },
    eventId: { type: Schema.Types.ObjectId, default: null },
    details: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ eventId: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });

export const AuditLogModel = model<AuditLogRecord>('AuditLog', auditLogSchema);
