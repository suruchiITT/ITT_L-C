import { conflict, forbidden, notFound, unauthorized } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { auditService } from '../audit/audit.service';
import { guestRepository } from '../guest/guest.repository';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { signAccessToken } from './accessToken';
import type { LoginInput, RegisterInput, UpdateProfileInput } from './auth.validation';
import { hashPassword, isPasswordCorrect } from './password';
import { type SessionResponse, startSession } from './session.service';

const toActor = ({ id, name, email, role }: UserDocument): AuthPrincipal => ({ id, name, email, role });

const recordAccountActivity = (user: UserDocument, action: string, details: string) =>
  auditService.record(toActor(user), { action, resource: 'USER', resourceId: user._id, details });

const register = async ({ name, email, password, role }: RegisterInput) => {
  if (await userRepository.findByEmail(email)) {
    throw conflict('An account with this email already exists.', 'EMAIL_TAKEN');
  }
  const user = await userRepository.create({ name, email, role, passwordHash: await hashPassword(password) });
  await recordAccountActivity(user, 'USER_REGISTERED', `${name} registered as ${role.toLowerCase()}`);
  return { message: 'User registered successfully', userId: user.id as string };
};

const login = async ({ email, password }: LoginInput): Promise<SessionResponse> => {
  const user = await userRepository.findByEmailWithPassword(email);
  const isCorrect = await isPasswordCorrect(password, user?.passwordHash);
  if (!user || !isCorrect) throw unauthorized('The email or password is not correct.');
  if (user.status !== 'ACTIVE') throw forbidden('This account is suspended. Contact the administrator.');

  await recordAccountActivity(user, 'USER_LOGGED_IN', `${user.name} logged in`);
  return startSession(user);
};

/** A guest's private invitation link works as their login. */
const loginGuest = async (invitationToken: string) => {
  const guest = await guestRepository.findOne({ invitationToken });
  if (!guest) throw notFound('Invitation');
  const principal = { id: guest.id as string, name: guest.name, role: 'GUEST' as const, eventId: String(guest.eventId) };
  return { accessToken: signAccessToken(principal), user: principal };
};

const getProfile = async (actor: AuthPrincipal) => {
  if (actor.role === 'GUEST') return actor;
  const user = await userRepository.findById(actor.id);
  if (!user) throw notFound('User');
  return user;
};

const updateProfile = async (actor: AuthPrincipal, changes: UpdateProfileInput) => {
  const user = await userRepository.updateById(actor.id, changes);
  if (!user) throw notFound('User');
  return user;
};

export const authService = { register, login, loginGuest, getProfile, updateProfile };
