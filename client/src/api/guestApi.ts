import { baseApi, changes } from './baseApi';
import type { RsvpAnswer } from './invitationApi';
import type { Guest, GuestUpdate, InvitationDesign, InvitationTemplate, RsvpSummary } from './types';

type InEvent<TInput = object> = { eventId: string } & TInput;

export interface GuestFilters {
  search?: string;
  side?: string;
  group?: string;
  rsvpStatus?: string;
}

export interface ImportResult {
  importedCount: number;
  skippedRows: { rowNumber: number; reason: string }[];
}

interface InvitationSettings {
  design: InvitationDesign;
  templates: InvitationTemplate[];
}

const withoutBlanks = (filters: GuestFilters): Record<string, string> =>
  Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

export const guestApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listGuests: build.query<Guest[], InEvent<GuestFilters>>({
      query: ({ eventId, ...filters }) => ({ url: `/events/${eventId}/guests`, params: withoutBlanks(filters) }), providesTags: ['Guest'],
    }),
    getRsvpSummary: build.query<RsvpSummary, string>({ query: (eventId) => `/events/${eventId}/guests/rsvp-summary`, providesTags: ['Guest'] }),
    saveGuest: build.mutation<Guest, InEvent<{ guestId?: string; details: object }>>({
      query: ({ eventId, guestId, details }) => ({
        url: `/events/${eventId}/guests${guestId ? `/${guestId}` : ''}`, method: guestId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: changes('Guest', 'Seating'),
    }),
    deleteGuest: build.mutation<unknown, InEvent<{ guestId: string }>>({
      query: ({ eventId, guestId }) => ({ url: `/events/${eventId}/guests/${guestId}`, method: 'DELETE' }), invalidatesTags: changes('Guest', 'Seating'),
    }),
    importGuests: build.mutation<ImportResult, InEvent<{ file: File }>>({
      query: ({ eventId, file }) => {
        const body = new FormData();
        body.append('file', file);
        return { url: `/events/${eventId}/guests/import`, method: 'POST', body };
      },
      invalidatesTags: changes('Guest'),
    }),
    saveRsvp: build.mutation<Guest, InEvent<{ guestId: string; answer: RsvpAnswer }>>({
      query: ({ eventId, guestId, answer }) => ({ url: `/events/${eventId}/guests/${guestId}/rsvp`, method: 'PUT', body: answer }),
      invalidatesTags: changes('Guest', 'Seating'),
    }),
    getInvitationLink: build.mutation<{ path: string }, InEvent<{ guestId: string }>>({
      query: ({ eventId, guestId }) => `/events/${eventId}/guests/${guestId}/invitation-link`,
    }),
    getInvitation: build.query<InvitationSettings, string>({ query: (eventId) => `/events/${eventId}/invitations`, providesTags: ['Invitation'] }),
    saveInvitation: build.mutation<InvitationSettings, InEvent<{ design: InvitationDesign }>>({
      query: ({ eventId, design }) => ({ url: `/events/${eventId}/invitations`, method: 'PUT', body: design }), invalidatesTags: ['Invitation', 'Activity'],
    }),
    sendInvitations: build.mutation<{ queuedCount: number; withoutEmailCount: number }, InEvent<{ guestIds?: string[] }>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/invitations/send`, method: 'POST', body }), invalidatesTags: ['Guest', 'Activity'],
    }),
    listGuestUpdates: build.query<GuestUpdate[], string>({ query: (eventId) => `/events/${eventId}/guests/broadcast`, providesTags: ['Invitation'] }),
    sendGuestUpdate: build.mutation<GuestUpdate, InEvent<{ subject: string; message: string; segment: GuestFilters }>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/guests/broadcast`, method: 'POST', body }), invalidatesTags: ['Invitation', 'Activity'],
    }),
  }),
});

export const {
  useListGuestsQuery, useGetRsvpSummaryQuery, useSaveGuestMutation, useDeleteGuestMutation, useImportGuestsMutation, useSaveRsvpMutation,
  useGetInvitationLinkMutation, useGetInvitationQuery, useSaveInvitationMutation, useSendInvitationsMutation, useListGuestUpdatesQuery,
  useSendGuestUpdateMutation,
} = guestApi;
