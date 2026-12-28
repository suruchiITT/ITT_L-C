import type { QueryFilter, SortOrder } from 'mongoose';
import { COMMITTED_BOOKING_STATUSES } from '../../constants';
import { dayRange } from '../../shared/utils/dateUtils';
import { toFindOptions, toPageResult } from '../../shared/utils/pagination';
import { escapeRegex } from '../../shared/utils/textUtils';
import { bookingRepository } from '../booking/booking.repository';
import type { VendorDocument, VendorRecord } from './vendor.model';
import { vendorRepository } from './vendor.repository';
import type { SearchVendorsInput } from './vendor.validation';

const sortOptions: Record<SearchVendorsInput['sortBy'], Record<string, SortOrder>> = {
  RATING: { ratingAverage: -1, ratingCount: -1 },
  PRICE_LOW: { 'priceRange.min': 1 },
  PRICE_HIGH: { 'priceRange.min': -1 },
  NEWEST: { createdAt: -1 },
};

const committedOn = (date: Date) => ({
  requestedDate: dayRange(date),
  status: { $in: COMMITTED_BOOKING_STATUSES },
});

export const isVendorAvailable = async (vendor: VendorDocument, date: Date, ignoredBookingId?: unknown): Promise<boolean> => {
  const { $gte: dayStart, $lt: nextDay } = dayRange(date);
  if (vendor.blockedDates.some((blocked) => blocked >= dayStart && blocked < nextDay)) return false;
  const filter = { vendorId: vendor._id, ...committedOn(date), _id: { $ne: ignoredBookingId } };
  return (await bookingRepository.count(filter as never)) < vendor.dailyCapacity;
};

const findFullyBookedVendorIds = async (date: Date): Promise<unknown[]> => {
  const bookings = await bookingRepository.findMany(committedOn(date) as never, { populate: { path: 'vendor', select: 'dailyCapacity' } });
  const bookingCounts = new Map<string, number>();
  bookings.forEach(({ vendorId }) => bookingCounts.set(String(vendorId), (bookingCounts.get(String(vendorId)) ?? 0) + 1));
  return bookings
    .filter((booking) => {
      const vendor = booking.get('vendor') as VendorDocument | null;
      return (bookingCounts.get(String(booking.vendorId)) ?? 0) >= (vendor?.dailyCapacity ?? 1);
    })
    .map(({ vendorId }) => vendorId);
};

const buildSearchFilter = async (input: SearchVendorsInput): Promise<QueryFilter<VendorRecord>> => {
  const { search, category, location, minRating, maxPrice, availableOn } = input;
  return {
    status: 'APPROVED',
    ...(search && { $text: { $search: search } }),
    ...(category && { category }),
    ...(location && { serviceArea: new RegExp(escapeRegex(location), 'i') }),
    ...(minRating !== undefined && { ratingAverage: { $gte: minRating } }),
    ...(maxPrice !== undefined && { 'priceRange.min': { $lte: maxPrice } }),
    ...(availableOn && {
      _id: { $nin: await findFullyBookedVendorIds(availableOn) },
      blockedDates: { $not: { $elemMatch: dayRange(availableOn) } },
    }),
  } as QueryFilter<VendorRecord>;
};

export const searchVendors = async (input: SearchVendorsInput) => {
  const filter = await buildSearchFilter(input);
  const [vendors, totalItems] = await Promise.all([
    vendorRepository.findMany(filter, { ...toFindOptions(input), sort: sortOptions[input.sortBy] }),
    vendorRepository.count(filter),
  ]);
  return toPageResult(vendors, totalItems, input);
};
