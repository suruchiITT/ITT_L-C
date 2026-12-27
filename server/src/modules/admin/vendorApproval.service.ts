import { conflict, notFound } from '../../shared/errors/appError';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { auditService } from '../audit/audit.service';
import { notificationService } from '../notification/notification.service';
import type { VendorDocument } from '../vendor/vendor.model';
import { vendorRepository } from '../vendor/vendor.repository';

/** Oldest first, so nobody waits forever. Includes the verification documents. */
const listPendingVendors = () => vendorRepository.findWithDocuments({ status: 'PENDING' });

const decide = async (vendorId: string, decision: Partial<VendorDocument>): Promise<VendorDocument> => {
  if (!(await vendorRepository.exists({ _id: vendorId } as never))) throw notFound('Vendor');
  const vendor = await vendorRepository.updateOne({ _id: vendorId, status: 'PENDING' } as never, decision as never);
  if (!vendor) throw conflict('This vendor has already been reviewed.');
  return vendor;
};

const approveVendor = async (actor: AuthPrincipal, vendorId: string) => {
  const vendor = await decide(vendorId, { status: 'APPROVED', rejectionReason: null });
  await notificationService.notify({
    userIds: [vendor.userId], type: 'VENDOR_REVIEW', title: 'Your vendor profile is approved',
    message: 'Planners can now find you and send booking requests.', link: '/vendor/profile',
  });
  await auditService.record(actor, {
    action: 'VENDOR_APPROVED', resource: 'VENDOR', resourceId: vendor._id, details: `${actor.name} approved ${vendor.businessName}`,
  });
  return vendor;
};

const rejectVendor = async (actor: AuthPrincipal, vendorId: string, reason: string) => {
  const vendor = await decide(vendorId, { status: 'REJECTED', rejectionReason: reason });
  await notificationService.notify({
    userIds: [vendor.userId], type: 'VENDOR_REVIEW', title: 'Your vendor profile needs changes',
    message: `${reason} You can correct your profile and send it again.`, link: '/vendor/profile',
  });
  await auditService.record(actor, {
    action: 'VENDOR_REJECTED', resource: 'VENDOR', resourceId: vendor._id, details: `${actor.name} rejected ${vendor.businessName}: ${reason}`,
  });
  return vendor;
};

export const vendorApprovalService = { listPendingVendors, approveVendor, rejectVendor };
