import { randomUUID } from 'node:crypto';
import { unauthorized } from '../../shared/errors/appError';
import { addDays } from '../../shared/utils/dateUtils';
import { createRandomToken, hashToken } from '../../shared/utils/tokenUtils';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { signAccessToken } from './accessToken';
import { refreshTokenRepository } from './auth.repository';

const refreshTokenDays = 7;

export interface SessionResponse {
  accessToken: string;
  refreshToken: string;
  user: Record<string, unknown>;
}

const createRefreshToken = async (userId: UserDocument['_id'], familyId: string): Promise<string> => {
  const refreshToken = createRandomToken();
  await refreshTokenRepository.create({
    userId,
    familyId,
    tokenHash: hashToken(refreshToken),
    expiresAt: addDays(new Date(), refreshTokenDays),
  });
  return refreshToken;
};

export const startSession = async (user: UserDocument, familyId: string = randomUUID()): Promise<SessionResponse> => {
  const refreshToken = await createRefreshToken(user._id, familyId);
  const { id, name, email, role, avatarUrl } = user;
  return { accessToken: signAccessToken({ id, role }), refreshToken, user: { id, name, email, role, avatarUrl } };
};

/** A token that was already used means it may have been stolen, so its whole family is closed. */
const handleReusedToken = async (tokenHash: string): Promise<never> => {
  const knownToken = await refreshTokenRepository.findOne({ tokenHash });
  if (knownToken) await refreshTokenRepository.revokeFamily(knownToken.familyId);
  throw unauthorized('Your session has expired. Please log in again.');
};

export const refreshSession = async (refreshToken: string): Promise<SessionResponse> => {
  const tokenHash = hashToken(refreshToken);
  const consumedToken = await refreshTokenRepository.consume(tokenHash);
  if (!consumedToken) return handleReusedToken(tokenHash);

  const user = await userRepository.findById(consumedToken.userId);
  if (user?.status !== 'ACTIVE') throw unauthorized('This account is not active.');
  return startSession(user, consumedToken.familyId);
};

export const endSession = async (refreshToken: string): Promise<void> => {
  const storedToken = await refreshTokenRepository.findOne({ tokenHash: hashToken(refreshToken) });
  if (storedToken) await refreshTokenRepository.revokeFamily(storedToken.familyId);
};
