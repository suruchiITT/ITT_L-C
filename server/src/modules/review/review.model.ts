import { type HydratedDocument, model, Schema, type Types } from 'mongoose';

export interface ReviewRecord {
  _id: Types.ObjectId;
  vendorId: Types.ObjectId;
  userId: Types.ObjectId;
  eventId: Types.ObjectId;
  bookingId: Types.ObjectId;
  rating: number;
  comment?: string;
  vendorReply?: string;
  createdAt: Date;
}

const reviewSchema = new Schema<ReviewRecord>(
  {
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    // One review per completed booking.
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: String,
    vendorReply: String,
  },
  { timestamps: true },
);

reviewSchema.virtual('reviewer', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });

export type ReviewDocument = HydratedDocument<ReviewRecord>;
export const ReviewModel = model<ReviewRecord>('Review', reviewSchema);
