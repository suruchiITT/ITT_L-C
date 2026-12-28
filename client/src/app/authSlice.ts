import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionUser } from '@/api/types';

interface AuthState {
  /** Kept in memory only, so other scripts cannot read it from browser storage. */
  accessToken: string | null;
  user: SessionUser | null;
  /** False until the app has checked whether the last session can continue. */
  isReady: boolean;
}

const initialState: AuthState = { accessToken: null, user: null, isReady: false };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted: (_state, { payload }: PayloadAction<{ accessToken: string; user: SessionUser }>) => ({
      ...payload,
      isReady: true,
    }),
    sessionEnded: () => ({ ...initialState, isReady: true }),
    userChanged: (state, { payload }: PayloadAction<Partial<SessionUser>>) => {
      if (state.user) Object.assign(state.user, payload);
    },
  },
});

export const { sessionStarted, sessionEnded, userChanged } = authSlice.actions;
export const authReducer = authSlice.reducer;
