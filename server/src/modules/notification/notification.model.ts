import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { NOTIFICATION_TYPES, type NotificationType } from '../../constants';

const ninetyDaysInSeconds = 90 * 24 * 60 * 60;

export interface NotificationRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  /** Page of the web app that the notification opens. */
  link?: string;
  read: boolean;
  /** Stops a scheduled reminder from being stored twice. */
  dedupeKey?: string;
  createdAt: Date;
}

const notificationSchema = new Schema<NotificationRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: String,
    read: { type: Boolean, default: false },
    dedupeKey: String,
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: ninetyDaysInSeconds });
notificationSchema.index(
  { userId: 1, dedupeKey: 1 },
  { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string' } } },
);

export type NotificationDocument = HydratedDocument<NotificationRecord>;
export const NotificationModel = model<NotificationRecord>('Notification', notificationSchema);
