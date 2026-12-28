import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { VENDOR_CATEGORIES, VENDOR_STATUSES, type VendorCategory, type VendorStatus } from '../../constants';

export interface PriceRange {
  min: number;
  max: number;
  unit: string;
}

export interface ServicePackage {
  name: string;
  description?: string;
  price: number;
}

export interface VendorFile {
  title: string;
  url: string;
}

export interface VendorRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  businessName: string;
  category: VendorCategory;
  description?: string;
  phone?: string;
  services: string[];
  priceRange: PriceRange;
  serviceArea: string[];
  packages: ServicePackage[];
  portfolio: VendorFile[];
  documents: VendorFile[];
  blockedDates: Date[];
  /** How many events the vendor can serve on one day. */
  dailyCapacity: number;
  ratingAverage: number;
  ratingCount: number;
  status: VendorStatus;
  rejectionReason?: string | null;
  createdAt: Date;
}

const vendorFileSchema = new Schema<VendorFile>(
  { title: { type: String, required: true }, url: { type: String, required: true } },
  { _id: false },
);

const vendorSchema = new Schema<VendorRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    category: { type: String, enum: VENDOR_CATEGORIES, required: true },
    description: String,
    phone: String,
    services: { type: [String], default: [] },
    priceRange: {
      min: { type: Number, required: true, min: 0 },
      max: { type: Number, required: true, min: 0 },
      unit: { type: String, default: 'per event' },
    },
    serviceArea: { type: [String], default: [] },
    packages: [
      { _id: false, name: { type: String, required: true }, description: String, price: { type: Number, required: true } },
    ],
    portfolio: { type: [vendorFileSchema], default: [] },
    // Private: only the vendor and the platform admin may see verification documents.
    documents: { type: [vendorFileSchema], default: [], select: false },
    blockedDates: { type: [Date], default: [] },
    dailyCapacity: { type: Number, default: 1, min: 1 },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    status: { type: String, enum: VENDOR_STATUSES, default: 'PENDING' },
    rejectionReason: String,
  },
  { timestamps: true },
);

vendorSchema.index({ businessName: 'text', services: 'text', serviceArea: 'text' });
vendorSchema.index({ status: 1, category: 1, ratingAverage: -1 });

export type VendorDocument = HydratedDocument<VendorRecord>;
export const VendorModel = model<VendorRecord>('Vendor', vendorSchema);
