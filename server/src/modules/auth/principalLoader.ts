import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { guestRepository } from '../guest/guest.repository';
import { userRepository } from '../user/user.repository';
import type { AccessTokenPayload } from './accessToken';

const loadGuest = async (guestId: string): Promise<AuthPrincipal | null> => {
  const guest = await guestRepository.findById(guestId);
  return guest && { id: guest.id, name: guest.name, email: guest.email, role: 'GUEST', eventId: String(guest.eventId) };
};

const loadUser = async (userId: string): Promise<AuthPrincipal | null> => {
  const user = await userRepository.findById(userId);
  if (user?.status !== 'ACTIVE') return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
};

/** Read from the database on each request, so a suspended account loses access at once. */
export const loadPrincipal = ({ sub, role }: AccessTokenPayload): Promise<AuthPrincipal | null> =>
  role === 'GUEST' ? loadGuest(sub) : loadUser(sub);
