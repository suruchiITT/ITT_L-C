import { baseApi } from './baseApi';
import type { Session } from './session';
import type { UserProfile } from './types';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: 'PLANNER' | 'VENDOR';
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    register: build.mutation<{ message: string }, RegisterInput>({ query: (body) => ({ url: '/auth/register', method: 'POST', body }) }),
    login: build.mutation<Session, { email: string; password: string }>({ query: (body) => ({ url: '/auth/login', method: 'POST', body }) }),
    logout: build.mutation<unknown, { refreshToken: string }>({ query: (body) => ({ url: '/auth/logout', method: 'POST', body }) }),
    requestResetCode: build.mutation<{ message: string }, { email: string }>({
      query: (body) => ({ url: '/auth/forgot-password', method: 'POST', body }),
    }),
    resetPassword: build.mutation<{ message: string }, { email: string; otp: string; newPassword: string }>({
      query: (body) => ({ url: '/auth/reset-password', method: 'POST', body }),
    }),
    getLoginOptions: build.query<{ isGoogleLoginEnabled: boolean }, void>({ query: () => '/auth/options' }),
    getProfile: build.query<UserProfile, void>({ query: () => '/auth/profile', providesTags: ['Profile'] }),
    updateProfile: build.mutation<UserProfile, Partial<UserProfile>>({
      query: (body) => ({ url: '/auth/profile', method: 'PUT', body }), invalidatesTags: ['Profile'],
    }),
    uploadFile: build.mutation<{ url: string; name: string }, File>({
      query: (file) => {
        const body = new FormData();
        body.append('file', file);
        return { url: '/uploads', method: 'POST', body };
      },
    }),
  }),
});

export const {
  useRegisterMutation, useLoginMutation, useLogoutMutation, useRequestResetCodeMutation, useResetPasswordMutation,
  useGetLoginOptionsQuery, useGetProfileQuery, useUpdateProfileMutation, useUploadFileMutation,
} = authApi;
