import { type HydratedDocument, model, Schema, type Types } from 'mongoose';

export interface MessageAttachment {
  name: string;
  url: string;
}

export interface MessageRecord {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  attachments: MessageAttachment[];
  createdAt: Date;
}

const messageSchema = new Schema<MessageRecord>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, default: '' },
    attachments: [{ _id: false, name: String, url: String }],
  },
  { timestamps: true },
);

messageSchema.virtual('sender', { ref: 'User', localField: 'senderId', foreignField: '_id', justOne: true });
messageSchema.index({ conversationId: 1, createdAt: -1 });

export type MessageDocument = HydratedDocument<MessageRecord>;
export const MessageModel = model<MessageRecord>('Message', messageSchema);
