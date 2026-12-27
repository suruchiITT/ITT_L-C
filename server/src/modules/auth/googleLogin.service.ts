import type { Profile } from 'passport-google-oauth20';
import type { UserRole } from '../../constants';
import { forbidden } from '../../shared/errors/appError';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { refreshTokenRepository } from './auth.repository';

type SelfRegisteredRole = Extract<UserRole, 'PLANNER' | 'VENDOR'>;

const readVerifiedEmail = (profile: Profile): string => {
  const email = profile.emails?.find(({ verified }) => verified)?.value;
  if (!email) throw forbidden('Google did not share a verified email address.');
  return email.toLowerCase();
};

/**
 * The existing password was set by someone who never proved they own this email.
 * Google has now proved it, so that password and its sessions are removed.
 */
const linkExistingAccount = async (user: UserDocument, oauthId: string): Promise<UserDocument> => {
  await refreshTokenRepository.revokeAllForUser(user._id);
  const changes = { oauthProvider: 'GOOGLE' as const, oauthId, passwordHash: null };
  return (await userRepository.updateById(user._id, changes)) ?? user;
};

export const findOrCreateGoogleUser = async (profile: Profile, role: SelfRegisteredRole): Promise<UserDocument> => {
  const linkedUser = await userRepository.findOne({ oauthId: profile.id });
  if (linkedUser) return linkedUser;

  const email = readVerifiedEmail(profile);
  const existingUser = await userRepository.findByEmail(email);
  if (existingUser) return linkExistingAccount(existingUser, profile.id);

  const avatarUrl = profile.photos?.[0]?.value;
  return userRepository.create({
    name: profile.displayName || email,
    email,
    role,
    avatarUrl,
    oauthProvider: 'GOOGLE',
    oauthId: profile.id,
  });
};
