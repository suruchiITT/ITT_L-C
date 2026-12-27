import { model, Schema, type Types } from 'mongoose';

/** An update the planner sent to some or all guests. */
export interface BroadcastRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  subject: string;
  message: string;
  recipientIds: Types.ObjectId[];
  createdAt: Date;
}

const broadcastSchema = new Schema<BroadcastRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    recipientIds: [{ type: Schema.Types.ObjectId, ref: 'Guest' }],
  },
  { timestamps: true },
);

export const BroadcastModel = model<BroadcastRecord>('Broadcast', broadcastSchema);
