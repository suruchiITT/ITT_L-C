import { baseApi } from './baseApi';
import type { DayPlan, EventAnalytics, EventDashboard, PlannerDashboard, VendorDashboard } from './types';

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPlannerDashboard: build.query<PlannerDashboard, void>({ query: () => '/dashboard', providesTags: ['Report'] }),
    getVendorDashboard: build.query<VendorDashboard, void>({ query: () => '/dashboard', providesTags: ['Report', 'Booking', 'Vendor'] }),
    getEventDashboard: build.query<EventDashboard, string>({ query: (eventId) => `/events/${eventId}/dashboard`, providesTags: ['Report'] }),
    getEventAnalytics: build.query<EventAnalytics, string>({ query: (eventId) => `/events/${eventId}/analytics`, providesTags: ['Report'] }),
    getDayPlan: build.query<DayPlan, { eventId: string; day?: string }>({
      query: ({ eventId, day }) => ({ url: `/events/${eventId}/day-plan`, params: { day } }),
      providesTags: ['SubEvent', 'Booking', 'Task', 'Event'],
    }),
  }),
});

export const {
  useGetPlannerDashboardQuery, useGetVendorDashboardQuery, useGetEventDashboardQuery, useGetEventAnalyticsQuery,
  useGetDayPlanQuery,
} = dashboardApi;
