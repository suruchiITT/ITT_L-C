import { model, Schema, type Types } from 'mongoose';

export interface PasswordResetRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  codeHash: string;
  attemptCount: number;
  expiresAt: Date;
}

const passwordResetSchema = new Schema<PasswordResetRecord>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  codeHash: { type: String, required: true },
  attemptCount: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetModel = model<PasswordResetRecord>('PasswordReset', passwordResetSchema);
