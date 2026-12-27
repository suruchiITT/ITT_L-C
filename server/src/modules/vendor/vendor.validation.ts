import { z } from 'zod';
import { VENDOR_CATEGORIES } from '../../constants';
import { paginationShape } from '../../shared/utils/pagination';
import { fileUrl, moneyAmount, optionalText, phoneText, requiredText } from '../../shared/utils/validationShapes';

const fileSchema = z.object({ title: requiredText(150), url: fileUrl });

const priceRangeSchema = z
  .object({ min: moneyAmount, max: moneyAmount, unit: requiredText(50) })
  .refine(({ min, max }) => max >= min, { message: 'The highest price must be at least the lowest price', path: ['max'] });

export const registerVendorSchema = z.object({
  businessName: requiredText(150),
  category: z.enum(VENDOR_CATEGORIES),
  description: optionalText(2000),
  phone: phoneText.optional(),
  services: z.array(requiredText(100)).max(30).default([]),
  priceRange: priceRangeSchema,
  serviceArea: z.array(requiredText(100)).min(1, 'Add at least one city').max(30),
  documents: z.array(fileSchema).max(10).default([]),
});

export const updateVendorSchema = z.object({
  businessName: requiredText(150).optional(),
  description: optionalText(2000),
  phone: phoneText.optional(),
  services: z.array(requiredText(100)).max(30).optional(),
  priceRange: priceRangeSchema.optional(),
  serviceArea: z.array(requiredText(100)).min(1, 'Add at least one city').max(30).optional(),
  packages: z.array(z.object({ name: requiredText(100), description: optionalText(500), price: moneyAmount })).max(20).optional(),
  portfolio: z.array(fileSchema).max(30).optional(),
  dailyCapacity: z.coerce.number().int().min(1).max(50).optional(),
});

export const availabilitySchema = z.object({ blockedDates: z.array(z.coerce.date()).max(366) });

export const searchVendorsSchema = z.object({
  ...paginationShape,
  limit: z.coerce.number().int().min(1).max(50).default(12),
  search: optionalText(100),
  category: z.enum(VENDOR_CATEGORIES).optional(),
  location: optionalText(100),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  availableOn: z.coerce.date().optional(),
  sortBy: z.enum(['RATING', 'PRICE_LOW', 'PRICE_HIGH', 'NEWEST']).default('RATING'),
});

export type RegisterVendorInput = z.infer<typeof registerVendorSchema>;
export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type SearchVendorsInput = z.infer<typeof searchVendorsSchema>;
