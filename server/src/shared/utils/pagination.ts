import { z } from 'zod';

export const paginationShape = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export interface PageRequest {
  page: number;
  limit: number;
}

export interface PageResult<TItem> {
  items: TItem[];
  page: number;
  totalItems: number;
  totalPages: number;
}

export const toFindOptions = ({ page, limit }: PageRequest) => ({ skip: (page - 1) * limit, limit });

export const toPageResult = <TItem>(items: TItem[], totalItems: number, { page, limit }: PageRequest): PageResult<TItem> => ({
  items,
  page,
  totalItems,
  totalPages: Math.max(1, Math.ceil(totalItems / limit)),
});
