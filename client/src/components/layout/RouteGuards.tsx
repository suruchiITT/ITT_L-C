import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { UserRole } from '@/api/types';
import { useAppSelector } from '@/app/store';
import { PageLoader } from '@/components/ui/Feedback';

/** Sends visitors to the login page and brings them back afterwards. The server checks access again. */
export const RequireLogin = ({ roles }: { roles?: UserRole[] }) => {
  const { user, isReady } = useAppSelector(({ auth }) => auth);
  const { pathname, search } = useLocation();
  if (!isReady) return <PageLoader label="Opening EventCraft" />;
  if (!user) return <Navigate to="/login" replace state={{ returnTo: pathname + search }} />;
  return !roles || roles.includes(user.role) ? <Outlet /> : <Navigate to="/dashboard" replace />;
};

/** Login pages make no sense for someone who is already logged in. */
export const RequireVisitor = () => {
  const { user, isReady } = useAppSelector(({ auth }) => auth);
  const returnTo = (useLocation().state as { returnTo?: string } | null)?.returnTo ?? '/dashboard';
  if (!isReady) return <PageLoader label="Opening EventCraft" />;
  return user ? <Navigate to={returnTo} replace /> : <Outlet />;
};
