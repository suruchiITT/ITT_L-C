import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import type { UserRole } from '../../constants';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

export const signAccessToken = ({ id, role }: Pick<AuthPrincipal, 'id' | 'role'>): string =>
  jwt.sign({ role }, env.JWT_ACCESS_SECRET, { subject: id, expiresIn: '15m', algorithm: 'HS256' });

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }) as unknown as AccessTokenPayload;
