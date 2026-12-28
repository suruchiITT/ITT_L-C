import { baseApi } from './baseApi';
import type { Activity, EventTemplate, Page, PlatformAnalytics, SystemConfig, UserProfile, Vendor } from './types';

export interface UserFilters {
  search?: string;
  role?: string;
  status?: string;
  page: number;
}

const withoutBlanks = (filters: object) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

export const adminApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getPlatformAnalytics: build.query<PlatformAnalytics, void>({ query: () => '/admin/analytics', providesTags: ['Report'] }),
    listPendingVendors: build.query<Vendor[], void>({ query: () => '/admin/vendors/pending', providesTags: ['Vendor'] }),
    approveVendor: build.mutation<Vendor, string>({
      query: (vendorId) => ({ url: `/admin/vendors/${vendorId}/approve`, method: 'PUT' }), invalidatesTags: ['Vendor', 'Report', 'AuditLog'],
    }),
    rejectVendor: build.mutation<Vendor, { vendorId: string; reason: string }>({
      query: ({ vendorId, reason }) => ({ url: `/admin/vendors/${vendorId}/reject`, method: 'PUT', body: { reason } }),
      invalidatesTags: ['Vendor', 'Report', 'AuditLog'],
    }),
    listUsers: build.query<Page<UserProfile>, UserFilters>({
      query: (filters) => ({ url: '/admin/users', params: withoutBlanks(filters) }), providesTags: ['User'],
    }),
    setAccountStatus: build.mutation<UserProfile, { userId: string; status: 'ACTIVE' | 'SUSPENDED' }>({
      query: ({ userId, status }) => ({ url: `/admin/users/${userId}/status`, method: 'PUT', body: { status } }), invalidatesTags: ['User', 'AuditLog'],
    }),
    deleteUser: build.mutation<unknown, string>({
      query: (userId) => ({ url: `/admin/users/${userId}`, method: 'DELETE' }), invalidatesTags: ['User', 'AuditLog', 'Report'],
    }),
    listAuditLogs: build.query<Page<Activity>, { page: number; resource?: string }>({
      query: (filters) => ({ url: '/admin/audit-logs', params: withoutBlanks({ ...filters, limit: 25 }) }), providesTags: ['AuditLog'],
    }),
    listTemplates: build.query<EventTemplate[], void>({ query: () => '/event-templates', providesTags: ['Template'] }),
    saveTemplate: build.mutation<EventTemplate, { templateId?: string; details: Omit<EventTemplate, 'id'> }>({
      query: ({ templateId, details }) => ({
        url: `/admin/event-templates${templateId ? `/${templateId}` : ''}`, method: templateId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: ['Template'],
    }),
    deleteTemplate: build.mutation<unknown, string>({
      query: (templateId) => ({ url: `/admin/event-templates/${templateId}`, method: 'DELETE' }), invalidatesTags: ['Template'],
    }),
    getSystemConfig: build.query<SystemConfig, void>({ query: () => '/admin/config', providesTags: ['Config'] }),
    updateSystemConfig: build.mutation<SystemConfig, SystemConfig>({
      query: (body) => ({ url: '/admin/config', method: 'PUT', body }), invalidatesTags: ['Config'],
    }),
  }),
});

export const {
  useGetPlatformAnalyticsQuery, useListPendingVendorsQuery, useApproveVendorMutation, useRejectVendorMutation, useListUsersQuery,
  useSetAccountStatusMutation, useDeleteUserMutation, useListAuditLogsQuery, useListTemplatesQuery, useSaveTemplateMutation, useDeleteTemplateMutation,
  useGetSystemConfigQuery, useUpdateSystemConfigMutation,
} = adminApi;
