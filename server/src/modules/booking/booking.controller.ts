import type { Request, Response } from 'express';
import type { BookingStatus } from '../../constants';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { bookingService } from './booking.service';
import { payMilestone } from './milestonePayment.service';

const bookingIdOf = (request: Request): string => getParam(request, 'bookingId');

export const requestBooking = async (request: Request, response: Response) => {
  response.status(201).json(await bookingService.requestBooking(getEvent(request), getActor(request), request.body));
};

export const listEventBookings = async (request: Request, response: Response) => {
  response.json(await bookingService.listEventBookings(getEvent(request)));
};

export const listVendorBookings = async (request: Request, response: Response) => {
  const { status } = getQuery<{ status?: BookingStatus }>(request);
  response.json(await bookingService.listVendorBookings(getActor(request), status));
};

export const getBooking = async (request: Request, response: Response) => {
  response.json(await bookingService.getBooking(bookingIdOf(request), getActor(request)));
};

export const sendQuote = async (request: Request, response: Response) => {
  response.json(await bookingService.sendQuote(bookingIdOf(request), getActor(request), request.body));
};

export const sendCounterOffer = async (request: Request, response: Response) => {
  response.json(await bookingService.sendCounterOffer(bookingIdOf(request), getActor(request), request.body));
};

export const confirmBooking = async (request: Request, response: Response) => {
  response.json(await bookingService.confirmBooking(bookingIdOf(request), getActor(request), request.body));
};

export const attachContract = async (request: Request, response: Response) => {
  response.json(await bookingService.attachContract(bookingIdOf(request), getActor(request), request.body.contractUrl));
};

export const recordPayment = async (request: Request, response: Response) => {
  const milestoneId = getParam(request, 'milestoneId');
  response.json(await payMilestone(bookingIdOf(request), milestoneId, getActor(request), request.body));
};

export const completeBooking = async (request: Request, response: Response) => {
  response.json(await bookingService.completeBooking(bookingIdOf(request), getActor(request)));
};

export const cancelBooking = async (request: Request, response: Response) => {
  response.json(await bookingService.cancelBooking(bookingIdOf(request), getActor(request), request.body.reason));
};

export const checkInVendor = async (request: Request, response: Response) => {
  response.json(await bookingService.checkInVendor(bookingIdOf(request), getActor(request), request.body.isCheckedIn));
};
