import { baseApi } from './baseApi';
import type { Guest, SeatingTable } from './types';

type InEvent<TInput = object> = { eventId: string } & TInput;

export const seatingApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listTables: build.query<SeatingTable[], string>({ query: (eventId) => `/events/${eventId}/tables`, providesTags: ['Seating'] }),
    saveTable: build.mutation<SeatingTable, InEvent<{ tableId?: string; details: { name: string; capacity: number } }>>({
      query: ({ eventId, tableId, details }) => ({
        url: `/events/${eventId}/tables${tableId ? `/${tableId}` : ''}`, method: tableId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: ['Seating'],
    }),
    deleteTable: build.mutation<unknown, InEvent<{ tableId: string }>>({
      query: ({ eventId, tableId }) => ({ url: `/events/${eventId}/tables/${tableId}`, method: 'DELETE' }), invalidatesTags: ['Seating', 'Guest'],
    }),
    assignSeat: build.mutation<Guest, InEvent<{ guestId: string; tableId: string | null }>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/seating`, method: 'PUT', body }), invalidatesTags: ['Seating', 'Guest'],
    }),
  }),
});

export const { useListTablesQuery, useSaveTableMutation, useDeleteTableMutation, useAssignSeatMutation } = seatingApi;
