import {
  CalendarDays, CalendarOff, ChartColumn, ClipboardList, FileText, House, ListChecks, type LucideIcon, MessageCircle, Settings2,
  ShieldCheck, Star, Store, UserRound, Users,
} from 'lucide-react';
import type { UserRole } from '@/api/types';

export interface NavigationItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

const messages: NavigationItem = { path: '/messages', label: 'Messages', icon: MessageCircle };
const myTasks: NavigationItem = { path: '/my-tasks', label: 'My tasks', icon: ListChecks };

export const navigationByRole: Record<UserRole, NavigationItem[]> = {
  PLANNER: [
    { path: '/dashboard', label: 'Dashboard', icon: House },
    { path: '/events', label: 'Events', icon: CalendarDays },
    { path: '/vendors', label: 'Find vendors', icon: Store },
    myTasks,
    messages,
  ],
  VENDOR: [
    { path: '/dashboard', label: 'Dashboard', icon: House },
    { path: '/vendor/bookings', label: 'Bookings', icon: ClipboardList },
    { path: '/vendor/availability', label: 'Availability', icon: CalendarOff },
    { path: '/vendor/profile', label: 'Business profile', icon: UserRound },
    { path: '/vendor/reviews', label: 'Reviews', icon: Star },
    myTasks,
    messages,
  ],
  SUPER_ADMIN: [
    { path: '/dashboard', label: 'Overview', icon: ChartColumn },
    { path: '/admin/vendors', label: 'Vendor approvals', icon: ShieldCheck },
    { path: '/admin/users', label: 'Users', icon: Users },
    { path: '/events', label: 'Events', icon: CalendarDays },
    { path: '/admin/templates', label: 'Event templates', icon: FileText },
    { path: '/admin/audit-logs', label: 'Audit log', icon: ClipboardList },
    { path: '/admin/settings', label: 'Settings', icon: Settings2 },
  ],
  GUEST: [],
};
