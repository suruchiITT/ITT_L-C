import { baseApi, changes } from './baseApi';
import type { Booking, BookingStatus, Conversation, Page, PaymentMethod, Review, Vendor, VendorAvailability } from './types';

export interface VendorSearch {
  search?: string;
  category?: string;
  location?: string;
  minRating?: string;
  maxPrice?: string;
  availableOn?: string;
  sortBy?: string;
  page?: number;
}

/** Every step that moves a booking forward is a PUT on its own small address. */
export type BookingStep =
  | { step: 'quote' | 'counter-offer'; body: { amount: number; note?: string } }
  | { step: 'confirm'; body: { milestones?: { title: string; amount: number; dueDate: string }[] } }
  | { step: 'contract'; body: { contractUrl: string } }
  | { step: `milestones/${string}/pay`; body: { paymentMethod: PaymentMethod; reference?: string } }
  | { step: 'complete'; body?: undefined }
  | { step: 'cancel'; body: { reason: string } }
  | { step: 'check-in'; body: { isCheckedIn: boolean } };

/** Empty filters are left out of the address. */
const withoutBlanks = (filters: object): Record<string, string> =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined));

export const vendorApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    searchVendors: build.query<Page<Vendor>, VendorSearch>({
      query: (filters) => ({ url: '/vendors', params: withoutBlanks(filters) }), providesTags: ['Vendor'],
    }),
    getVendor: build.query<Vendor, string>({ query: (vendorId) => `/vendors/${vendorId}`, providesTags: ['Vendor'] }),
    getAvailability: build.query<VendorAvailability, string>({
      query: (vendorId) => `/vendors/${vendorId}/availability`, providesTags: ['Vendor', 'Booking'],
    }),
    getOwnVendor: build.query<Vendor, void>({ query: () => '/vendors/me', providesTags: ['Vendor'] }),
    registerVendor: build.mutation<Vendor, object>({
      query: (body) => ({ url: '/vendors/register', method: 'POST', body }), invalidatesTags: changes('Vendor'),
    }),
    updateOwnVendor: build.mutation<Vendor, Partial<Vendor>>({
      query: (body) => ({ url: '/vendors/me', method: 'PUT', body }), invalidatesTags: changes('Vendor'),
    }),
    updateAvailability: build.mutation<VendorAvailability, string[]>({
      query: (blockedDates) => ({ url: '/vendors/me/availability', method: 'PUT', body: { blockedDates } }), invalidatesTags: ['Vendor'],
    }),
    listVendorReviews: build.query<Review[], string>({ query: (vendorId) => `/vendors/${vendorId}/reviews`, providesTags: ['Review'] }),
    listEventBookings: build.query<Booking[], string>({ query: (eventId) => `/events/${eventId}/bookings`, providesTags: ['Booking'] }),
    listVendorBookings: build.query<Booking[], BookingStatus | ''>({
      query: (status) => ({ url: '/bookings', params: withoutBlanks({ status }) }), providesTags: ['Booking'],
    }),
    requestBooking: build.mutation<Booking, { eventId: string; details: object }>({
      query: ({ eventId, details }) => ({ url: `/events/${eventId}/bookings`, method: 'POST', body: details }), invalidatesTags: changes('Booking'),
    }),
    getBooking: build.query<Booking, string>({ query: (bookingId) => `/bookings/${bookingId}`, providesTags: ['Booking'] }),
    moveBooking: build.mutation<Booking, { bookingId: string } & BookingStep>({
      query: ({ bookingId, step, body }) => ({ url: `/bookings/${bookingId}/${step}`, method: 'PUT', body: body ?? {} }),
      invalidatesTags: changes('Booking', 'Budget'),
    }),
    openBookingChat: build.mutation<Conversation, string>({
      query: (bookingId) => ({ url: `/bookings/${bookingId}/conversation`, method: 'POST' }), invalidatesTags: ['Conversation'],
    }),
    getBookingReview: build.query<Review | null, string>({ query: (bookingId) => `/bookings/${bookingId}/review`, providesTags: ['Review'] }),
    addReview: build.mutation<Review, { bookingId: string; rating: number; comment?: string }>({
      query: ({ bookingId, ...body }) => ({ url: `/bookings/${bookingId}/review`, method: 'POST', body }), invalidatesTags: changes('Review', 'Vendor'),
    }),
    replyToReview: build.mutation<Review, { reviewId: string; vendorReply: string }>({
      query: ({ reviewId, vendorReply }) => ({ url: `/reviews/${reviewId}/reply`, method: 'PUT', body: { vendorReply } }), invalidatesTags: ['Review'],
    }),
  }),
});

export const {
  useSearchVendorsQuery, useGetVendorQuery, useGetAvailabilityQuery, useGetOwnVendorQuery, useRegisterVendorMutation,
  useUpdateOwnVendorMutation, useUpdateAvailabilityMutation, useListVendorReviewsQuery, useListEventBookingsQuery,
  useListVendorBookingsQuery, useRequestBookingMutation, useGetBookingQuery, useMoveBookingMutation, useOpenBookingChatMutation,
  useGetBookingReviewQuery, useAddReviewMutation, useReplyToReviewMutation,
} = vendorApi;
