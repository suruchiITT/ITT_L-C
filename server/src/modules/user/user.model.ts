import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { ACCOUNT_STATUSES, type AccountStatus, USER_ROLES, type UserRole } from '../../constants';

export interface UserRecord {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string | null;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  oauthProvider?: 'GOOGLE';
  oauthId?: string;
  status: AccountStatus;
  emailNotifications: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserRecord>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never returned by default; login asks for it explicitly.
    passwordHash: { type: String, select: false },
    role: { type: String, enum: USER_ROLES, required: true },
    phone: String,
    avatarUrl: String,
    oauthProvider: { type: String, enum: ['GOOGLE'] },
    oauthId: { type: String, select: false },
    status: { type: String, enum: ACCOUNT_STATUSES, default: 'ACTIVE' },
    emailNotifications: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, status: 1 });

export type UserDocument = HydratedDocument<UserRecord>;
export const UserModel = model<UserRecord>('User', userSchema);
