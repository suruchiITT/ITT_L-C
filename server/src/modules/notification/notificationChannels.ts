import { env } from '../../config/env';
import { renderEmail } from '../../shared/email/emailLayout';
import { emailService } from '../../shared/email/emailService';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import { runInBackground } from '../../shared/utils/runInBackground';
import type { UserDocument } from '../user/user.model';
import type { NotificationDocument } from './notification.model';

/** One way of reaching a user. Add a new class here to support another channel, such as SMS. */
export interface NotificationChannel {
  deliver(notification: NotificationDocument, recipient: UserDocument): void;
}

class InAppNotificationChannel implements NotificationChannel {
  deliver(notification: NotificationDocument, recipient: UserDocument): void {
    realtimeGateway.sendToUsers([recipient.id], 'notification:new', notification.toJSON());
  }
}

class EmailNotificationChannel implements NotificationChannel {
  deliver({ title, message, link }: NotificationDocument, recipient: UserDocument): void {
    if (!recipient.emailNotifications) return;
    const action = link ? { label: 'Open EventCraft', url: `${env.CLIENT_URL}${link}` } : undefined;
    const html = renderEmail({ heading: title, paragraphs: [`Hello ${recipient.name},`, message], action });
    runInBackground('notification email', () => emailService.send({ to: recipient.email, subject: title, html }));
  }
}

export const notificationChannels: NotificationChannel[] = [
  new InAppNotificationChannel(),
  new EmailNotificationChannel(),
];
