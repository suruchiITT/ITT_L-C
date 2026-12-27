import type { SortOrder } from 'mongoose';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import { type VendorDocument, VendorModel, type VendorRecord } from './vendor.model';

class VendorRepository extends BaseRepository<VendorRecord> {
  /** Verification documents are hidden unless they are asked for. */
  async findWithDocuments(filter: object, sort: Record<string, SortOrder> = { createdAt: 1 }): Promise<VendorDocument[]> {
    return this.model.find(filter).select('+documents').sort(sort) as unknown as VendorDocument[];
  }

  async findByUserId(userId: string): Promise<VendorDocument | null> {
    return this.findOne({ userId } as never);
  }
}

export const vendorRepository = new VendorRepository(VendorModel);
