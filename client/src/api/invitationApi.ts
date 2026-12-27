import { type BaseQueryFn, createApi } from '@reduxjs/toolkit/query/react';
import type { GuestPortal, MealPreference, RsvpStatus } from './types';

export interface RsvpAnswer {
  status: RsvpStatus;
  mealPreference?: MealPreference;
  dietaryNotes?: string;
  plusOnes: number;
}

interface InvitationRequest {
  invitationToken: string;
  path: string;
  method?: string;
  body?: object;
}

interface RequestError {
  status: number | 'FETCH_ERROR';
  data?: unknown;
}

const accessTokens = new Map<string, string>();

const send = async (path: string, method: string, body?: object, accessToken?: string) => {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => undefined);
  if (!response.ok) throw { status: response.status, data } satisfies RequestError;
  return data;
};

const logInAsGuest = async (invitationToken: string): Promise<string> => {
  const { accessToken } = await send('/auth/guest-login', 'POST', { invitationToken });
  accessTokens.set(invitationToken, accessToken);
  return accessToken;
};

const sendAsGuest = async ({ invitationToken, path, method = 'GET', body }: InvitationRequest) => {
  const knownToken = accessTokens.get(invitationToken);
  try {
    return await send(path, method, body, knownToken ?? (await logInAsGuest(invitationToken)));
  } catch (error) {
    // The guest left the page open until the token expired: log in again and repeat once.
    if (!knownToken || (error as RequestError).status !== 401) throw error;
    return send(path, method, body, await logInAsGuest(invitationToken));
  }
};

const guestQuery: BaseQueryFn<InvitationRequest, unknown, RequestError> = async (request) => {
  try {
    return { data: await sendAsGuest(request) };
  } catch (error) {
    return { error: typeof (error as RequestError).status === 'number' ? (error as RequestError) : { status: 'FETCH_ERROR' } };
  }
};

/**
 * Separate from baseApi on purpose: a planner can open a guest's link in the same
 * browser without losing their own session.
 */
export const invitationApi = createApi({
  reducerPath: 'invitationApi',
  baseQuery: guestQuery,
  tagTypes: ['Portal'],
  endpoints: (build) => ({
    getGuestPortal: build.query<GuestPortal, string>({
      query: (invitationToken) => ({ invitationToken, path: '/guest-portal' }),
      providesTags: ['Portal'],
    }),
    answerInvitation: build.mutation<unknown, { invitationToken: string; eventId: string; guestId: string; answer: RsvpAnswer }>({
      query: ({ invitationToken, eventId, guestId, answer }) => ({
        invitationToken, path: `/events/${eventId}/guests/${guestId}/rsvp`, method: 'PUT', body: answer,
      }),
      invalidatesTags: ['Portal'],
    }),
  }),
});

export const { useGetGuestPortalQuery, useAnswerInvitationMutation } = invitationApi;
