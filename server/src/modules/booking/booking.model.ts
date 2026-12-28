import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import {
  BOOKING_STATUSES,
  type BookingStatus,
  MILESTONE_STATUSES,
  type MilestoneStatus,
  PAYMENT_METHODS,
  type PaymentMethod,
  VENDOR_CATEGORIES,
  type VendorCategory,
} from '../../constants';

export interface PaymentMilestone {
  _id: Types.ObjectId;
  title: string;
  amount: number;
  dueDate: Date;
  status: MilestoneStatus;
  paidAt?: Date;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
}

/** One step of the negotiation: a vendor quote or a planner counter-offer. */
export interface OfferRecord {
  offeredBy: 'VENDOR' | 'PLANNER';
  amount: number;
  note?: string;
  createdAt: Date;
}

export interface BookingRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  vendorId: Types.ObjectId;
  subEventId: Types.ObjectId | null;
  requestedBy: Types.ObjectId;
  category: VendorCategory;
  package?: string;
  message?: string;
  requestedDate: Date;
  status: BookingStatus;
  offers: OfferRecord[];
  /** The latest vendor quote; it becomes the agreed price on confirmation. */
  quoteAmount: number | null;
  contractUrl?: string;
  milestones: Types.DocumentArray<PaymentMilestone>;
  checkedInAt?: Date | null;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const milestoneSchema = new Schema<PaymentMilestone>({
  title: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: MILESTONE_STATUSES, default: 'PENDING' },
  paidAt: Date,
  paymentMethod: { type: String, enum: PAYMENT_METHODS },
  paymentReference: String,
});

const offerSchema = new Schema<OfferRecord>(
  {
    offeredBy: { type: String, enum: ['VENDOR', 'PLANNER'], required: true },
    amount: { type: Number, required: true, min: 0 },
    note: String,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const bookingSchema = new Schema<BookingRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true },
    subEventId: { type: Schema.Types.ObjectId, ref: 'SubEvent', default: null },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: VENDOR_CATEGORIES, required: true },
    package: String,
    message: String,
    requestedDate: { type: Date, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'REQUESTED' },
    offers: { type: [offerSchema], default: [] },
    quoteAmount: { type: Number, default: null },
    contractUrl: String,
    milestones: { type: [milestoneSchema], default: [] },
    checkedInAt: { type: Date, default: null },
    cancellationReason: String,
  },
  { timestamps: true },
);

// Virtuals give "vendor", "event" and "subEvent" objects next to their ids.
bookingSchema.virtual('vendor', { ref: 'Vendor', localField: 'vendorId', foreignField: '_id', justOne: true });
bookingSchema.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
bookingSchema.virtual('subEvent', { ref: 'SubEvent', localField: 'subEventId', foreignField: '_id', justOne: true });

bookingSchema.index({ eventId: 1, status: 1 });
bookingSchema.index({ vendorId: 1, requestedDate: 1, status: 1 });
bookingSchema.index({ 'milestones.status': 1, 'milestones.dueDate': 1 });

export type BookingDocument = HydratedDocument<BookingRecord>;
export const BookingModel = model<BookingRecord>('Booking', bookingSchema);
