import { env } from '../../config/env';
import { badRequest } from '../../shared/errors/appError';
import { renderEmail } from '../../shared/email/emailLayout';
import { emailService } from '../../shared/email/emailService';
import { runInBackground } from '../../shared/utils/runInBackground';
import { createOneTimeCode, hashToken } from '../../shared/utils/tokenUtils';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { passwordResetRepository, refreshTokenRepository } from './auth.repository';
import type { ResetPasswordInput } from './auth.validation';
import { hashPassword } from './password';

const codeLifetimeMinutes = 10;
const maximumAttempts = 5;

// Six digits are easy to guess from a plain hash, so the server secret is mixed in.
const hashCode = (code: string): string => hashToken(`${env.JWT_ACCESS_SECRET}:${code}`);

const sendCode = async (user: UserDocument): Promise<void> => {
  const code = createOneTimeCode();
  const expiresAt = new Date(Date.now() + codeLifetimeMinutes * 60 * 1000);
  await passwordResetRepository.replaceCode(user._id, hashCode(code), expiresAt);
  const html = renderEmail({
    heading: 'Reset your password',
    paragraphs: [`Your code is ${code}. It works for ${codeLifetimeMinutes} minutes.`, 'If you did not ask for this, ignore this email.'],
  });
  await emailService.send({ to: user.email, subject: 'Your EventCraft password code', html });
};

/** The answer is the same for unknown emails, so nobody can check who has an account. */
export const requestPasswordReset = async (email: string) => {
  const user = await userRepository.findByEmail(email);
  if (user?.status === 'ACTIVE') runInBackground('password reset email', () => sendCode(user));
  return { message: 'If this email has an account, a 6-digit code is on its way.' };
};

const invalidCode = () => badRequest('This code is wrong or has expired. Request a new one.');

export const resetPassword = async ({ email, otp, newPassword }: ResetPasswordInput) => {
  const user = await userRepository.findByEmail(email);
  const resetRequest = user && (await passwordResetRepository.takeAttempt(user._id, maximumAttempts));
  if (!user || resetRequest?.codeHash !== hashCode(otp)) throw invalidCode();

  await userRepository.updateById(user._id, { passwordHash: await hashPassword(newPassword) });
  await passwordResetRepository.deleteById(resetRequest._id);
  await refreshTokenRepository.revokeAllForUser(user._id);
  return { message: 'Your password has been changed. Please log in.' };
};
