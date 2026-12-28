import 'dotenv/config';
import { z } from 'zod';

// Blank lines in .env arrive as empty strings, so treat them as "not set".
const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/eventcraft'),
  JWT_ACCESS_SECRET: z.string().min(32, 'must be at least 32 characters'),
  ADMIN_EMAIL: optionalText,
  ADMIN_PASSWORD: optionalText,
  SMTP_HOST: optionalText,
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: optionalText,
  SMTP_PASSWORD: optionalText,
  EMAIL_FROM: z.string().default('EventCraft <no-reply@eventcraft.local>'),
  CLOUDINARY_CLOUD_NAME: optionalText,
  CLOUDINARY_API_KEY: optionalText,
  CLOUDINARY_API_SECRET: optionalText,
  GOOGLE_CLIENT_ID: optionalText,
  GOOGLE_CLIENT_SECRET: optionalText,
  GOOGLE_CALLBACK_URL: z.string().default('http://localhost:5000/api/auth/google/callback'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const problems = parsedEnv.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid server/.env settings:\n${problems.join('\n')}`);
}

export const env = parsedEnv.data;
export const isTestEnvironment = env.NODE_ENV === 'test';
export const isProduction = env.NODE_ENV === 'production';
export const isGoogleLoginEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
