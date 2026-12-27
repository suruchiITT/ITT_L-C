import { CalendarDays, MapPin } from 'lucide-react';
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { useGetEventQuery } from '@/api/eventApi';
import type { EventSummary } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { QueryView } from '@/components/ui/Feedback';
import { useEventRoom } from '@/hooks/useRealtime';
import { cn } from '@/lib/cn';
import { daysUntil, describeDaysLeft, formatDayRange } from '@/lib/format';

const tabs = [
  { path: '', label: 'Overview' },
  { path: 'schedule', label: 'Ceremonies' },
  { path: 'vendors', label: 'Vendors' },
  { path: 'budget', label: 'Budget' },
  { path: 'guests', label: 'Guests' },
  { path: 'invitations', label: 'Invitations' },
  { path: 'seating', label: 'Seating' },
  { path: 'tasks', label: 'Tasks' },
  { path: 'day-of', label: 'Day-of plan' },
  { path: 'reports', label: 'Reports' },
  { path: 'settings', label: 'Settings' },
];

export interface EventContext {
  event: EventSummary;
  /** False for co-planners who may only look. */
  canEdit: boolean;
}

export const useEventContext = () => useOutletContext<EventContext>();

const EventHeader = ({ event }: { event: EventSummary }) => (
  <header className="no-print overflow-hidden rounded-xl bg-aubergine-900 text-white">
    <div className="toran" aria-hidden />
    <div className="flex flex-wrap items-end justify-between gap-4 px-6 pt-4 pb-5">
      <div className="min-w-0">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{event.title}</h1>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-white/85">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {formatDayRange(event.startDate, event.endDate)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden /> {event.venue}
          </span>
        </p>
      </div>
      <div className="flex items-center gap-3">
        <span className="font-semibold text-marigold-400">{describeDaysLeft(daysUntil(event.startDate))}</span>
        <StatusBadge status={event.status} />
      </div>
    </div>
  </header>
);

const EventTabs = ({ eventId }: { eventId: string }) => (
  <nav aria-label="Event sections" className="no-print mt-3 mb-6 flex gap-x-1 overflow-x-auto border-b border-line [scrollbar-width:none] sm:flex-wrap">
    {tabs.map(({ path, label }) => (
      <NavLink
        key={path} to={`/events/${eventId}${path && `/${path}`}`} end={path === ''}
        className={({ isActive }) =>
          cn('border-b-2 border-transparent px-3 py-2 font-semibold whitespace-nowrap text-muted hover:text-ink', isActive && 'border-rani-600 text-rani-700')
        }
      >
        {label}
      </NavLink>
    ))}
  </nav>
);

const EventLayout = () => {
  const { eventId = '' } = useParams();
  useEventRoom(eventId);
  return (
    <QueryView query={useGetEventQuery(eventId)}>
      {(event) => (
        <>
          <EventHeader event={event} />
          <EventTabs eventId={eventId} />
          <Outlet context={{ event, canEdit: event.permission !== 'VIEW' } satisfies EventContext} />
        </>
      )}
    </QueryView>
  );
};

export default EventLayout;
