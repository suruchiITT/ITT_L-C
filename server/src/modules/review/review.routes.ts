import type { Request, Response } from 'express';
import { z } from 'zod';
import { getActor, getParam } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { optionalText, requiredText } from '../../shared/utils/validationShapes';
import { loadBooking } from '../booking/bookingAccess';
import { reviewService } from './review.service';

const reviewSchema = z.object({ rating: z.coerce.number().int().min(1).max(5), comment: optionalText(2000) });
const replySchema = z.object({ vendorReply: requiredText(1000) });

const addReview = async (request: Request, response: Response) => {
  response.status(201).json(await reviewService.addReview(getParam(request, 'bookingId'), getActor(request), request.body));
};

const getBookingReview = async (request: Request, response: Response) => {
  const { booking } = await loadBooking(getParam(request, 'bookingId'), getActor(request), 'VIEW');
  response.json(await reviewService.findBookingReview(booking.id));
};

const listVendorReviews = async (request: Request, response: Response) => {
  response.json(await reviewService.listVendorReviews(getParam(request, 'vendorId')));
};

const replyToReview = async (request: Request, response: Response) => {
  const { vendorReply } = request.body;
  response.json(await reviewService.replyToReview(getParam(request, 'reviewId'), getActor(request), vendorReply));
};

const members = ['PLANNER', 'VENDOR', 'SUPER_ADMIN'] as const;

export const reviewRouter = createModuleRouter('Reviews', [
  { method: 'post', path: '/bookings/:bookingId/review', summary: 'Rate a vendor after the event', access: ['PLANNER'], body: reviewSchema, handler: addReview },
  { method: 'get', path: '/bookings/:bookingId/review', summary: 'Get the review of a booking', access: members, handler: getBookingReview },
  { method: 'get', path: '/vendors/:vendorId/reviews', summary: 'List the reviews of a vendor', access: members, handler: listVendorReviews },
  { method: 'put', path: '/reviews/:reviewId/reply', summary: 'Vendor replies to a review', access: ['VENDOR'], body: replySchema, handler: replyToReview },
]);
