import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'error';
}

const toastSlice = createSlice({
  name: 'toast',
  initialState: [] as Toast[],
  reducers: {
    toastShown: {
      prepare: (message: string, tone: Toast['tone'] = 'success') => ({ payload: { id: nanoid(), message, tone } }),
      // Only the latest three stay on screen.
      reducer: (state, { payload }: PayloadAction<Toast>) => [...state.slice(-2), payload],
    },
    toastClosed: (state, { payload }: PayloadAction<string>) => state.filter(({ id }) => id !== payload),
  },
});

export const { toastShown, toastClosed } = toastSlice.actions;
export const toastReducer = toastSlice.reducer;
