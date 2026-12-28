import { type BaseQueryFn, createApi, type FetchArgs, fetchBaseQuery, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { sessionEnded, sessionStarted } from '@/app/authSlice';
import type { RootState } from '@/app/store';
import { refreshSession } from './session';

const sendRequest = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const { accessToken } = (getState() as RootState).auth;
    if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
    return headers;
  },
});

const isLoginRequest = (request: string | FetchArgs): boolean =>
  (typeof request === 'string' ? request : request.url).startsWith('/auth/log');

/** When the short-lived access token has expired, gets a new one and repeats the request once. */
const sendWithRefresh: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (request, api, options) => {
  const result = await sendRequest(request, api, options);
  if (result.error?.status !== 401 || isLoginRequest(request)) return result;

  const session = await refreshSession();
  if (!session) {
    api.dispatch(sessionEnded());
    return result;
  }
  api.dispatch(sessionStarted(session));
  return sendRequest(request, api, options);
};

export const tagTypes = [
  'Profile', 'Event', 'Member', 'SubEvent', 'Activity', 'Template', 'Vendor', 'Booking', 'Review', 'Budget', 'Guest', 'Seating',
  'Invitation', 'Task', 'Conversation', 'Message', 'Notification', 'User', 'AuditLog', 'Config', 'Report',
] as const;

export type TagType = (typeof tagTypes)[number];

/** Each feature adds its own endpoints in a separate file. */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: sendWithRefresh,
  tagTypes,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});

/** "Report" covers every dashboard and chart, because almost any change affects them. */
export const changes = (...tags: TagType[]): TagType[] => [...tags, 'Activity', 'Report'];
