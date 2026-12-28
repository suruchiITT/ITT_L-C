import type { Types } from 'mongoose';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import { PasswordResetModel, type PasswordResetRecord } from './passwordReset.model';
import { RefreshTokenModel, type RefreshTokenRecord } from './refreshToken.model';

class RefreshTokenRepository extends BaseRepository<RefreshTokenRecord> {
  /** Marks a token as used. Two simultaneous calls cannot both succeed. */
  async consume(tokenHash: string) {
    const now = new Date();
    return this.updateOne({ tokenHash, revokedAt: null, expiresAt: { $gt: now } }, { revokedAt: now });
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.updateMany({ familyId, revokedAt: null }, { revokedAt: new Date() });
  }

  async revokeAllForUser(userId: unknown): Promise<void> {
    await this.updateMany({ userId, revokedAt: null } as never, { revokedAt: new Date() });
  }
}

class PasswordResetRepository extends BaseRepository<PasswordResetRecord> {
  async replaceCode(userId: Types.ObjectId, codeHash: string, expiresAt: Date): Promise<void> {
    await this.model.updateOne({ userId }, { codeHash, expiresAt, attemptCount: 0 }, { upsert: true });
  }

  /** Counts the attempt before the code is compared, so guesses cannot be raced. */
  async takeAttempt(userId: unknown, maximumAttempts: number) {
    const filter = { userId, expiresAt: { $gt: new Date() }, attemptCount: { $lt: maximumAttempts } };
    return this.updateOne(filter as never, { $inc: { attemptCount: 1 } });
  }
}

export const refreshTokenRepository = new RefreshTokenRepository(RefreshTokenModel);
export const passwordResetRepository = new PasswordResetRepository(PasswordResetModel);
