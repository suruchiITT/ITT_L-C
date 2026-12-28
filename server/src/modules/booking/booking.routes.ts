import { createModuleRouter } from '../../shared/http/routeRegistry';
import * as controller from './booking.controller';
import * as schemas from './booking.validation';

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;
const members = ['PLANNER', 'VENDOR', 'SUPER_ADMIN'] as const;

export const bookingRouter = createModuleRouter('Bookings', [
  { method: 'post', path: '/events/:eventId/bookings', summary: 'Ask a vendor for a booking', access: planners, eventPermission: 'EDIT', body: schemas.createBookingSchema, handler: controller.requestBooking },
  { method: 'get', path: '/events/:eventId/bookings', summary: 'List the bookings of an event', access: planners, eventPermission: 'VIEW', handler: controller.listEventBookings },
  { method: 'get', path: '/bookings', summary: 'List the bookings I received as a vendor', access: ['VENDOR'], query: schemas.listBookingsSchema, handler: controller.listVendorBookings },
  { method: 'get', path: '/bookings/:bookingId', summary: 'Get one booking', access: members, handler: controller.getBooking },
  { method: 'put', path: '/bookings/:bookingId/quote', summary: 'Vendor sends or revises a quote', access: ['VENDOR'], body: schemas.offerSchema, handler: controller.sendQuote },
  { method: 'put', path: '/bookings/:bookingId/counter-offer', summary: 'Planner asks for a different price', access: planners, body: schemas.offerSchema, handler: controller.sendCounterOffer },
  { method: 'put', path: '/bookings/:bookingId/confirm', summary: 'Confirm the quote and create payments', access: planners, body: schemas.confirmBookingSchema, handler: controller.confirmBooking },
  { method: 'put', path: '/bookings/:bookingId/contract', summary: 'Attach the signed contract', access: members, body: schemas.contractSchema, handler: controller.attachContract },
  { method: 'put', path: '/bookings/:bookingId/milestones/:milestoneId/pay', summary: 'Record a payment to the vendor', access: planners, body: schemas.payMilestoneSchema, handler: controller.recordPayment },
  { method: 'put', path: '/bookings/:bookingId/complete', summary: 'Mark the booking as completed', access: planners, handler: controller.completeBooking },
  { method: 'put', path: '/bookings/:bookingId/cancel', summary: 'Cancel the booking', access: members, body: schemas.cancelBookingSchema, handler: controller.cancelBooking },
  { method: 'put', path: '/bookings/:bookingId/check-in', summary: 'Check the vendor in on the day', access: members, body: schemas.checkInSchema, handler: controller.checkInVendor },
]);
