import { CircleAlert, CircleCheck, LoaderCircle, X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store';
import { type Toast, toastClosed } from '@/app/toastSlice';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/apiError';
import { Button } from './Button';

export const PageLoader = ({ label = 'Loading' }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted">
    <LoaderCircle className="size-5 animate-spin" aria-hidden />
    {label}…
  </div>
);

export const EmptyState = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-line px-6 py-10 text-center">
    <p className="text-lg font-semibold">{title}</p>
    {children && <p className="mx-auto mt-1 max-w-md text-muted">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorNote = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger-100 px-3 py-2 text-danger-600">
    <CircleAlert className="mt-1 size-4 shrink-0" aria-hidden />
    <span>{children}</span>
  </p>
);

interface QueryState<TData> {
  data?: TData;
  error?: unknown;
  refetch?: () => unknown;
}

/** Shows the loader or the error of a request, and the content once the data is there. */
export const QueryView = <TData,>({ query, children }: { query: QueryState<TData>; children: (data: NonNullable<TData>) => ReactNode }) => {
  if (query.data !== undefined && query.data !== null) return <>{children(query.data as NonNullable<TData>)}</>;
  if (!query.error) return <PageLoader />;
  return (
    <div className="mx-auto max-w-lg space-y-3 py-10 text-center">
      <ErrorNote>{getErrorMessage(query.error)}</ErrorNote>
      {query.refetch && (
        <Button variant="secondary" onClick={() => void query.refetch?.()}>
          Try again
        </Button>
      )}
    </div>
  );
};

const ToastMessage = ({ id, message, tone }: Toast) => {
  const dispatch = useAppDispatch();
  useEffect(() => {
    const timer = setTimeout(() => dispatch(toastClosed(id)), tone === 'error' ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [dispatch, id, tone]);
  const Icon = tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <div className={cn('flex items-start gap-3 rounded-lg px-4 py-3 text-white shadow-lg', tone === 'error' ? 'bg-danger-600' : 'bg-aubergine-900')}>
      <Icon className="mt-1 size-4 shrink-0" aria-hidden />
      <p className="flex-1">{message}</p>
      <button type="button" aria-label="Dismiss" onClick={() => dispatch(toastClosed(id))}>
        <X className="size-4" />
      </button>
    </div>
  );
};

export const Toaster = () => {
  const toasts = useAppSelector((state) => state.toasts);
  return (
    <div aria-live="polite" className="fixed inset-x-4 bottom-4 z-[60] ml-auto max-w-sm space-y-2">
      {toasts.map((toast) => (
        <ToastMessage key={toast.id} {...toast} />
      ))}
    </div>
  );
};
