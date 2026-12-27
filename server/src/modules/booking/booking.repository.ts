import type { Types } from 'mongoose';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import { BookingModel, type BookingRecord } from './booking.model';

/** Related records shown together with a booking. */
export const bookingRelations = [
  { path: 'vendor', select: 'businessName category phone userId ratingAverage' },
  { path: 'event', select: 'title venue startDate endDate ownerId' },
  { path: 'subEvent', select: 'title date startTime endTime' },
];

class BookingRepository extends BaseRepository<BookingRecord> {
  /** Money promised to vendors but not paid yet, grouped by category. */
  async sumPendingPayments(eventId: Types.ObjectId): Promise<Map<string, number>> {
    const rows = await this.aggregate<{ _id: string; total: number }>([
      { $match: { eventId, status: { $in: COMMITTED_BOOKING_STATUSES } } },
      { $unwind: '$milestones' },
      { $match: { 'milestones.status': 'PENDING' } },
      { $group: { _id: '$category', total: { $sum: '$milestones.amount' } } },
    ]);
    return new Map(rows.map(({ _id, total }) => [_id, total]));
  }
}

export const bookingRepository = new BookingRepository(BookingModel);
