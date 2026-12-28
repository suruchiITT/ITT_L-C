import { baseApi, changes } from './baseApi';
import type {
  EventMember, EventPermission, EventSummary, ScheduleItem, SharedEvent, SubEvent,
} from './types';

type InEvent<TInput = object> = { eventId: string } & TInput;
type SubEventInput = Omit<SubEvent, 'id' | 'scheduleItems'>;
type ScheduleItemInput = Omit<ScheduleItem, 'id'>;

export const eventApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Never kept after leaving a page, so a deleted event cannot show up again.
    listEvents: build.query<EventSummary[], void>({ query: () => '/events', providesTags: ['Event'], keepUnusedDataFor: 0 }),
    getEvent: build.query<EventSummary, string>({ query: (eventId) => `/events/${eventId}`, providesTags: ['Event'] }),
    createEvent: build.mutation<EventSummary, object>({
      query: (body) => ({ url: '/events', method: 'POST', body }), invalidatesTags: changes('Event'),
    }),
    updateEvent: build.mutation<EventSummary, InEvent<Partial<EventSummary>>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}`, method: 'PUT', body }), invalidatesTags: changes('Event'),
    }),
    deleteEvent: build.mutation<unknown, string>({
      query: (eventId) => ({ url: `/events/${eventId}`, method: 'DELETE' }), invalidatesTags: ['Report'],
    }),
    listMembers: build.query<EventMember[], string>({ query: (eventId) => `/events/${eventId}/members`, providesTags: ['Member', 'Booking'] }),
    saveCollaborator: build.mutation<EventMember[], InEvent<{ email: string; permission: EventPermission }>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/collaborators`, method: 'POST', body }), invalidatesTags: changes('Member'),
    }),
    removeCollaborator: build.mutation<EventMember[], InEvent<{ userId: string }>>({
      query: ({ eventId, userId }) => ({ url: `/events/${eventId}/collaborators/${userId}`, method: 'DELETE' }), invalidatesTags: changes('Member'),
    }),
    listSubEvents: build.query<SubEvent[], string>({ query: (eventId) => `/events/${eventId}/sub-events`, providesTags: ['SubEvent'] }),
    saveSubEvent: build.mutation<SubEvent, InEvent<{ subEventId?: string; details: SubEventInput }>>({
      query: ({ eventId, subEventId, details }) => ({
        url: `/events/${eventId}/sub-events${subEventId ? `/${subEventId}` : ''}`, method: subEventId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: changes('SubEvent'),
    }),
    deleteSubEvent: build.mutation<unknown, InEvent<{ subEventId: string }>>({
      query: ({ eventId, subEventId }) => ({ url: `/events/${eventId}/sub-events/${subEventId}`, method: 'DELETE' }),
      invalidatesTags: changes('SubEvent'),
    }),
    saveScheduleItem: build.mutation<SubEvent, InEvent<{ subEventId: string; itemId?: string; details: ScheduleItemInput }>>({
      query: ({ eventId, subEventId, itemId, details }) => ({
        url: `/events/${eventId}/sub-events/${subEventId}/schedule-items${itemId ? `/${itemId}` : ''}`,
        method: itemId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: ['SubEvent'],
    }),
    deleteScheduleItem: build.mutation<SubEvent, InEvent<{ subEventId: string; itemId: string }>>({
      query: ({ eventId, subEventId, itemId }) => ({
        url: `/events/${eventId}/sub-events/${subEventId}/schedule-items/${itemId}`, method: 'DELETE',
      }),
      invalidatesTags: ['SubEvent'],
    }),
    getSharedEvent: build.query<SharedEvent, string>({ query: (shareCode) => `/public/events/${shareCode}` }),
  }),
});

export const {
  useListEventsQuery, useGetEventQuery, useCreateEventMutation, useUpdateEventMutation, useDeleteEventMutation, useListMembersQuery,
  useSaveCollaboratorMutation, useRemoveCollaboratorMutation, useListSubEventsQuery, useSaveSubEventMutation, useDeleteSubEventMutation,
  useSaveScheduleItemMutation, useDeleteScheduleItemMutation, useGetSharedEventQuery,
} = eventApi;
