import { z } from 'zod';
import { emailText, fileUrl, phoneText, requiredText } from '../../shared/utils/validationShapes';

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters')
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number');

export const registerSchema = z.object({
  name: requiredText(100),
  email: emailText,
  password: newPassword,
  // Administrators are never created through public registration.
  role: z.enum(['PLANNER', 'VENDOR']),
});

export const loginSchema = z.object({ email: emailText, password: z.string().min(1).max(200) });

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(20).max(200) });

export const guestLoginSchema = z.object({ invitationToken: z.string().min(20).max(200) });

export const forgotPasswordSchema = z.object({ email: emailText });

export const resetPasswordSchema = z.object({
  email: emailText,
  otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
  newPassword,
});

export const updateProfileSchema = z.object({
  name: requiredText(100).optional(),
  phone: phoneText.or(z.literal('')).optional(),
  avatarUrl: fileUrl.optional(),
  emailNotifications: z.boolean().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
