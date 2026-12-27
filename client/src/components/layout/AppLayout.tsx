import { Bell, LogOut, Menu, X } from 'lucide-react';
import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useListConversationsQuery, useListNotificationsQuery } from '@/api/messageApi';
import { useCurrentUser } from '@/app/store';
import { Avatar } from '@/components/Avatar';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PageLoader } from '@/components/ui/Feedback';
import { useRealtimeUpdates } from '@/hooks/useRealtime';
import { useLogOut } from '@/hooks/useSession';
import { cn } from '@/lib/cn';
import { humanize } from '@/lib/format';
import { Logo } from './Logo';
import { type NavigationItem, navigationByRole } from './navigation';

const CountBubble = ({ count, label }: { count: number; label: string }) =>
  count > 0 ? (
    <span className="ml-auto min-w-6 rounded-full bg-marigold-400 px-1.5 text-center text-sm font-bold text-aubergine-900">
      {count > 99 ? '99+' : count}
      <span className="sr-only"> {label}</span>
    </span>
  ) : null;

const SidebarLink = ({ path, label, icon: Icon, count, onOpen }: NavigationItem & { count: number; onOpen: () => void }) => (
  <NavLink
    to={path}
    onClick={onOpen}
    className={({ isActive }) =>
      cn('flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-white/80 hover:bg-aubergine-700 hover:text-white', isActive && 'bg-aubergine-700 text-white')
    }
  >
    <Icon className="size-5" aria-hidden />
    {label}
    <CountBubble count={count} label="unread" />
  </NavLink>
);

const useUnreadCounts = (): Record<string, number> => {
  const isAdmin = useCurrentUser()?.role === 'SUPER_ADMIN';
  const { data: conversations = [] } = useListConversationsQuery(undefined, { skip: isAdmin });
  const { data: notifications } = useListNotificationsQuery();
  return {
    '/messages': conversations.reduce((total, { unreadCount }) => total + unreadCount, 0),
    '/notifications': notifications?.unreadCount ?? 0,
  };
};

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const user = useCurrentUser();
  const logOut = useLogOut();
  const unreadCounts = useUnreadCounts();
  if (!user) return null;
  const links = [...navigationByRole[user.role], { path: '/notifications', label: 'Notifications', icon: Bell }];
  return (
    <div className={cn('no-print fixed inset-y-0 left-0 z-30 w-64 flex-col overflow-y-auto bg-aubergine-900 text-white lg:flex', isOpen ? 'flex' : 'hidden')}>
      <div className="toran shrink-0" aria-hidden />
      <div className="flex items-center justify-between px-5 pt-5 pb-6">
        <Link to="/dashboard" onClick={onClose}>
          <Logo />
        </Link>
        <button type="button" aria-label="Close menu" className="lg:hidden" onClick={onClose}>
          <X className="size-6" />
        </button>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-1 px-3">
        {links.map((link) => (
          <SidebarLink key={link.path} {...link} count={unreadCounts[link.path] ?? 0} onOpen={onClose} />
        ))}
      </nav>
      <div className="m-3 flex items-center gap-2 rounded-lg bg-aubergine-800 p-3">
        <Link to="/profile" onClick={onClose} className="flex min-w-0 flex-1 items-center gap-2 hover:underline">
          <Avatar name={user.name} url={user.avatarUrl} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{user.name}</span>
            <span className="block text-sm text-white/75">{humanize(user.role)}</span>
          </span>
        </Link>
        <button type="button" aria-label="Log out" title="Log out" className="rounded-md p-2 hover:bg-aubergine-700" onClick={() => void logOut()}>
          <LogOut className="size-5" />
        </button>
      </div>
    </div>
  );
};

const MobileBar = ({ onOpenMenu }: { onOpenMenu: () => void }) => (
  <div className="no-print sticky top-0 z-20 flex items-center gap-4 bg-aubergine-900 px-4 py-3 text-white lg:hidden">
    <button type="button" aria-label="Open menu" onClick={onOpenMenu}>
      <Menu className="size-6" />
    </button>
    <Logo className="text-xl" />
  </div>
);

export const AppLayout = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useRealtimeUpdates();
  return (
    <div className="min-h-dvh lg:pl-64 print:pl-0">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <MobileBar onOpenMenu={() => setIsMenuOpen(true)} />
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <main id="content" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
        <Suspense fallback={<PageLoader />}>
          <ErrorBoundary pathname={pathname}>
            <Outlet />
          </ErrorBoundary>
        </Suspense>
      </main>
    </div>
  );
};
