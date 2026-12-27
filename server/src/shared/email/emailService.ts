import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { htmlToPlainText } from '../utils/textUtils';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}

/** Sends real email through any SMTP provider, including SendGrid. */
class SmtpEmailService implements EmailService {
  private readonly transporter: Transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
  });

  async send(message: EmailMessage): Promise<void> {
    await this.transporter.sendMail({ from: env.EMAIL_FROM, text: htmlToPlainText(message.html), ...message });
  }
}

/** Used when no SMTP settings exist: the email text is printed in the server log. */
class ConsoleEmailService implements EmailService {
  async send({ to, subject, html }: EmailMessage): Promise<void> {
    logger.info({ to, subject, plainText: htmlToPlainText(html) }, 'Email (not sent, SMTP is not configured)');
  }
}

export const emailService: EmailService = env.SMTP_HOST ? new SmtpEmailService() : new ConsoleEmailService();
