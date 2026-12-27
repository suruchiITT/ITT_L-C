import type { UserRole } from '../constants';
import { hashPassword } from '../modules/auth/password';
import { userRepository } from '../modules/user/user.repository';
import { vendorRepository } from '../modules/vendor/vendor.repository';
import { vendorService } from '../modules/vendor/vendor.service';
import type { AuthPrincipal } from '../shared/types/authPrincipal';
import { type SampleVendor, samplePassword, samplePlanners, sampleVendors } from './sampleData';

export interface SeededVendor {
  vendorId: string;
  owner: AuthPrincipal;
}

const createAccount = async (name: string, email: string, role: UserRole): Promise<AuthPrincipal> => {
  const user = await userRepository.create({ name, email, role, passwordHash: await hashPassword(samplePassword) });
  return { id: user.id as string, name, email, role };
};

const createVendorAccount = async (sample: SampleVendor): Promise<[string, SeededVendor]> => {
  const { key, ownerName, packages, isPending, ...registration } = sample;
  const owner = await createAccount(ownerName, `${key.toLowerCase()}@eventcraft.local`, 'VENDOR');
  const vendor = await vendorService.registerVendor(owner, { ...registration, phone: '+919800000001', documents: [] });
  await vendorRepository.updateById(vendor._id, { packages, dailyCapacity: 2, status: isPending ? 'PENDING' : 'APPROVED' });
  return [key, { vendorId: vendor.id as string, owner }];
};

export const createPlanners = (): Promise<AuthPrincipal[]> =>
  Promise.all(samplePlanners.map(({ name, email }) => createAccount(name, email, 'PLANNER')));

export const createVendors = async (): Promise<Map<string, SeededVendor>> =>
  new Map(await Promise.all(sampleVendors.map(createVendorAccount)));
