import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { conflict, notFound } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { startOfDay } from '../../shared/utils/dateUtils';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import { notificationService } from '../notification/notification.service';
import { userRepository } from '../user/user.repository';
import type { VendorDocument } from './vendor.model';
import { vendorRepository } from './vendor.repository';
import type { RegisterVendorInput, UpdateVendorInput } from './vendor.validation';

const notifyAdministrators = async (vendor: VendorDocument): Promise<void> => {
  const administrators = await userRepository.findMany({ role: 'SUPER_ADMIN' });
  await notificationService.notify({
    userIds: administrators.map(({ id }) => id), type: 'VENDOR_APPROVAL', title: 'A vendor is waiting for approval',
    message: `${vendor.businessName} sent their profile for review.`, link: '/admin/vendors',
  });
};

const saveRegistration = async (actor: AuthPrincipal, input: RegisterVendorInput): Promise<VendorDocument> => {
  const existingVendor = await vendorRepository.findByUserId(actor.id);
  if (!existingVendor) return vendorRepository.create({ ...input, userId: actor.id as never });
  if (existingVendor.status !== 'REJECTED') throw conflict('You already have a vendor profile.');
  // A rejected vendor may correct the details and send them again.
  return existingVendor.set({ ...input, status: 'PENDING', rejectionReason: null }).save();
};

const registerVendor = async (actor: AuthPrincipal, input: RegisterVendorInput) => {
  const vendor = await saveRegistration(actor, input);
  await notifyAdministrators(vendor);
  await auditService.record(actor, {
    action: 'VENDOR_REGISTERED', resource: 'VENDOR', resourceId: vendor._id, details: `${vendor.businessName} registered as a vendor`,
  });
  return vendor;
};

const getOwnVendor = async (actor: AuthPrincipal): Promise<VendorDocument> => {
  const [vendor] = await vendorRepository.findWithDocuments({ userId: actor.id });
  if (!vendor) throw notFound('Vendor profile');
  return vendor;
};

const updateOwnVendor = async (actor: AuthPrincipal, changes: UpdateVendorInput) => {
  const vendor = await getOwnVendor(actor);
  await vendor.set(changes).save();
  await auditService.record(actor, {
    action: 'VENDOR_UPDATED', resource: 'VENDOR', resourceId: vendor._id, details: `${vendor.businessName} updated their profile`,
  });
  return vendor;
};

const updateAvailability = async (actor: AuthPrincipal, blockedDates: Date[]) => {
  const vendor = await getOwnVendor(actor);
  await vendor.set({ blockedDates: blockedDates.map(startOfDay) }).save();
  return getAvailability(vendor);
};

const getAvailability = async (vendor: VendorDocument) => {
  const filter = { vendorId: vendor._id, status: { $in: COMMITTED_BOOKING_STATUSES } };
  const bookings = await bookingRepository.findMany(filter, { sort: { requestedDate: 1 } });
  return { blockedDates: vendor.blockedDates, bookedDates: bookings.map(({ requestedDate }) => requestedDate) };
};

/** Profiles that are not approved can only be opened by their owner or an administrator. */
const getVendorProfile = async (actor: AuthPrincipal, vendorId: string): Promise<VendorDocument> => {
  const vendor = await vendorRepository.findById(vendorId);
  const isVisible = vendor?.status === 'APPROVED' || actor.role === 'SUPER_ADMIN' || String(vendor?.userId) === actor.id;
  if (!vendor || !isVisible) throw notFound('Vendor');
  return vendor;
};

export const vendorService = {
  registerVendor, getOwnVendor, updateOwnVendor, updateAvailability, getAvailability, getVendorProfile,
};
