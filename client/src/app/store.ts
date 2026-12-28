import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { baseApi } from '@/api/baseApi';
import { invitationApi } from '@/api/invitationApi';
import { authReducer } from './authSlice';
import { toastReducer } from './toastSlice';

export const createStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      toasts: toastReducer,
      [baseApi.reducerPath]: baseApi.reducer,
      [invitationApi.reducerPath]: invitationApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware, invitationApi.middleware),
  });

export const store = createStore();

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useCurrentUser = () => useAppSelector(({ auth }) => auth.user);
