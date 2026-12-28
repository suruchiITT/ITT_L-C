import { useCallback, useState } from 'react';
import { useAppDispatch } from '@/app/store';
import { toastShown } from '@/app/toastSlice';
import { getErrorMessage } from '@/lib/apiError';

export const useToast = () => {
  const dispatch = useAppDispatch();
  return useCallback((message: string, tone?: 'success' | 'error') => void dispatch(toastShown(message, tone)), [dispatch]);
};

/** Runs a request from a button: blocks double clicks and shows the outcome as a short message. */
export const useAction = () => {
  const showToast = useToast();
  const [isBusy, setIsBusy] = useState(false);
  const run = async <TResult>(work: () => Promise<TResult>, successMessage?: string): Promise<TResult | undefined> => {
    if (isBusy) return undefined;
    setIsBusy(true);
    try {
      const result = await work();
      if (successMessage) showToast(successMessage);
      return result;
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
      return undefined;
    } finally {
      setIsBusy(false);
    }
  };
  return { run, isBusy };
};
