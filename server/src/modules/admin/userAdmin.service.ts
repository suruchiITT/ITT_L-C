import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { conflict, forbidden, notFound } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { toFindOptions, toPageResult } from '../../shared/utils/pagination';
import { escapeRegex } from '../../shared/utils/textUtils';
import { auditService } from '../audit/audit.service';
import { refreshTokenRepository } from '../auth/auth.repository';
import { bookingRepository } from '../booking/booking.repository';
import { eventRepository } from '../event/event.repository';
import type { UserDocument } from '../user/user.model';
import { userRepository } from '../user/user.repository';
import { vendorRepository } from '../vendor/vendor.repository';
import type { ListUsersInput } from './admin.validation';

const listUsers = async ({ role, status, search, ...page }: ListUsersInput) => {
  const pattern = search ? new RegExp(escapeRegex(search), 'i') : undefined;
  const filter = {
    status: status ?? { $ne: 'DELETED' as const },
    ...(role && { role }),
    ...(pattern && { $or: [{ name: pattern }, { email: pattern }] }),
  };
  const [items, totalItems] = await Promise.all([
    userRepository.findMany(filter, toFindOptions(page)),
    userRepository.count(filter),
  ]);
  return toPageResult(items, totalItems, page);
};

/** Administrators cannot lock each other, or themselves, out of the platform. */
const findManageableUser = async (userId: string): Promise<UserDocument> => {
  const user = await userRepository.findById(userId);
  if (!user || user.status === 'DELETED') throw notFound('User');
  if (user.role === 'SUPER_ADMIN') throw forbidden('Administrator accounts cannot be changed here.');
  return user;
};

const setAccountStatus = async (actor: AuthPrincipal, userId: string, status: 'ACTIVE' | 'SUSPENDED') => {
  const user = await findManageableUser(userId);
  await user.set({ status }).save();
  if (status === 'SUSPENDED') await refreshTokenRepository.revokeAllForUser(user._id);
  await auditService.record(actor, {
    action: `USER_${status}`, resource: 'USER', resourceId: user._id, details: `${actor.name} set ${user.email} to ${status.toLowerCase()}`,
  });
  return user;
};

const assertHasNoOpenWork = async (user: UserDocument): Promise<void> => {
  const vendor = await vendorRepository.findByUserId(user.id);
  const openStatuses = COMMITTED_BOOKING_STATUSES.filter((status) => status !== 'COMPLETED');
  const [ownedEvents, openBookings] = await Promise.all([
    eventRepository.count({ ownerId: user._id, status: { $in: ['PLANNING', 'IN_PROGRESS'] } }),
    vendor ? bookingRepository.count({ vendorId: vendor._id, status: { $in: openStatuses } }) : 0,
  ]);
  if (ownedEvents + openBookings > 0) {
    throw conflict('This person still has active events or bookings. Suspend the account instead.');
  }
  if (vendor) await vendor.set({ status: 'REJECTED', rejectionReason: 'The account was deleted.' }).save();
};

/** Personal details are erased, but the record stays so old bookings and logs still make sense. */
const deleteUser = async (actor: AuthPrincipal, userId: string): Promise<void> => {
  const user = await findManageableUser(userId);
  await assertHasNoOpenWork(user);
  await refreshTokenRepository.revokeAllForUser(user._id);
  await userRepository.updateById(user._id, {
    $set: { name: 'Deleted user', email: `deleted-${user.id}@eventcraft.invalid`, status: 'DELETED' },
    $unset: { passwordHash: 1, phone: 1, avatarUrl: 1, oauthId: 1, oauthProvider: 1 },
  });
  await auditService.record(actor, {
    action: 'USER_DELETED', resource: 'USER', resourceId: user._id, details: `${actor.name} deleted an account`,
  });
};

export const userAdminService = { listUsers, setAccountStatus, deleteUser };
