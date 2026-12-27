import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { CONVERSATION_TYPES, type ConversationType } from '../../constants';

export interface ConversationRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  type: ConversationType;
  title?: string;
  participantIds: Types.ObjectId[];
  lastMessageText?: string;
  lastMessageAt: Date;
  /** Unread message count per user id. */
  unreadCounts: Map<string, number>;
}

const conversationSchema = new Schema<ConversationRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    type: { type: String, enum: CONVERSATION_TYPES, required: true },
    title: String,
    participantIds: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    lastMessageText: String,
    lastMessageAt: { type: Date, default: Date.now },
    unreadCounts: { type: Map, of: Number, default: {} },
  },
  { timestamps: true },
);

conversationSchema.virtual('participants', { ref: 'User', localField: 'participantIds', foreignField: '_id' });
conversationSchema.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
conversationSchema.index({ participantIds: 1, lastMessageAt: -1 });
conversationSchema.index({ eventId: 1 });

export type ConversationDocument = HydratedDocument<ConversationRecord>;
export const ConversationModel = model<ConversationRecord>('Conversation', conversationSchema);
