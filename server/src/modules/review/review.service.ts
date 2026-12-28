import type { Types } from 'mongoose';
import { conflict, notFound } from '../../shared/errors/appError';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { auditService } from '../audit/audit.service';
import { loadBookingAs } from '../booking/bookingAccess';
import { notificationService } from '../notification/notification.service';
import { vendorRepository } from '../vendor/vendor.repository';
import { ReviewModel, type ReviewRecord } from './review.model';

const reviewRepository = new BaseRepository<ReviewRecord>(ReviewModel);

const refreshVendorRating = async (vendorId: Types.ObjectId): Promise<void> => {
  const [result] = await reviewRepository.aggregate<{ average: number; total: number }>([
    { $match: { vendorId } },
    { $group: { _id: null, average: { $avg: '$rating' }, total: { $sum: 1 } } },
  ]);
  await vendorRepository.updateById(vendorId, {
    ratingAverage: Math.round((result?.average ?? 0) * 10) / 10,
    ratingCount: result?.total ?? 0,
  });
};

const addReview = async (bookingId: string, actor: AuthPrincipal, input: { rating: number; comment?: string }) => {
  const { booking, event, vendor } = await loadBookingAs('PLANNER', bookingId, actor);
  if (booking.status !== 'COMPLETED') throw conflict('You can review a vendor after the booking is completed.');
  if (await reviewRepository.exists({ bookingId: booking._id })) throw conflict('This booking already has a review.');

  const review = await reviewRepository.create({
    ...input, vendorId: vendor._id, eventId: event._id, bookingId: booking._id, userId: actor.id as never,
  });
  await refreshVendorRating(vendor._id);
  await notificationService.notify({
    userIds: [vendor.userId], type: 'VENDOR_REVIEW', title: `New ${input.rating}-star review`,
    message: `${actor.name} reviewed your work for ${event.title}.`, link: '/vendor/reviews',
  });
  await auditService.record(actor, {
    action: 'REVIEW_ADDED', resource: 'REVIEW', resourceId: review._id, eventId: event._id,
    details: `${actor.name} gave ${vendor.businessName} ${input.rating} stars`,
  });
  return review;
};

const listVendorReviews = (vendorId: string) =>
  reviewRepository.findMany({ vendorId } as never, { populate: { path: 'reviewer', select: 'name avatarUrl' } });

const findBookingReview = (bookingId: string) => reviewRepository.findOne({ bookingId } as never);

const replyToReview = async (reviewId: string, actor: AuthPrincipal, vendorReply: string) => {
  const vendor = await vendorRepository.findByUserId(actor.id);
  const review = vendor && (await reviewRepository.updateOne({ _id: reviewId, vendorId: vendor._id } as never, { vendorReply }));
  if (!review) throw notFound('Review');
  return review;
};

export const reviewService = { addReview, listVendorReviews, findBookingReview, replyToReview };
