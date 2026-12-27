import type { QueryFilter } from 'mongoose';
import { logger } from '../../config/logger';
import type { NotificationType } from '../../constants';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import type { EventRecord } from '../event/event.model';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { NotificationModel, type NotificationRecord } from './notification.model';
import { notificationChannels } from './notificationChannels';

const notificationRepository = new BaseRepository<NotificationRecord>(NotificationModel);

export interface NotificationRequest {
  userIds: unknown[];
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  /** The same key is delivered to a user only once, which keeps reminders from repeating. */
  dedupeKey?: string;
}

const isDuplicateKeyError = (error: unknown): boolean => (error as { code?: number }).code === 11000;

const deliverToUser = async (recipient: UserDocument, request: NotificationRequest): Promise<void> => {
  const { type, title, message, link, dedupeKey } = request;
  try {
    const content = { userId: recipient._id, type, title, message, link, dedupeKey };
    const notification = await notificationRepository.create(content);
    notificationChannels.forEach((channel) => channel.deliver(notification, recipient));
  } catch (error) {
    if (!isDuplicateKeyError(error)) logger.error({ error, type }, 'Could not deliver notification');
  }
};

const notify = async (request: NotificationRequest): Promise<void> => {
  const uniqueUserIds = [...new Set(request.userIds.filter(Boolean).map(String))];
  const filter = { _id: { $in: uniqueUserIds }, status: 'ACTIVE' } as unknown as QueryFilter<UserDocument>;
  const recipients = await userRepository.findMany(filter as never);
  await Promise.all(recipients.map((recipient) => deliverToUser(recipient, request)));
};

/** The owner and the co-planners who can act on the event, except the person who caused it. */
const plannerIds = (event: Pick<EventRecord, 'ownerId' | 'collaborators'>, exceptUserId?: string): string[] => {
  const editors = event.collaborators.filter(({ permission }) => permission !== 'VIEW');
  const userIds = [event.ownerId, ...editors.map(({ userId }) => userId)].map(String);
  return userIds.filter((userId) => userId !== exceptUserId);
};

const listForUser = async (userId: string) => {
  const [items, unreadCount] = await Promise.all([
    notificationRepository.findMany({ userId } as never, { limit: 50 }),
    notificationRepository.count({ userId, read: false } as never),
  ]);
  return { items, unreadCount };
};

const markAsRead = (userId: string, notificationId?: string): Promise<void> =>
  notificationRepository.updateMany(
    { userId, read: false, ...(notificationId && { _id: notificationId }) } as never,
    { read: true },
  );

export const notificationService = { notify, plannerIds, listForUser, markAsRead };
