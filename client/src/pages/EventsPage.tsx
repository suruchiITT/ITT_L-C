import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useListEventsQuery } from '@/api/eventApi';
import type { EventSummary } from '@/api/types';
import { useCurrentUser } from '@/app/store';
import { StatusBadge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField } from '@/components/ui/Fields';
import { PageHeader } from '@/components/ui/Panel';
import { formatDayRange, humanize } from '@/lib/format';
import { eventStatuses, toOptions } from '@/lib/options';

const EventRow = ({ event, isShared }: { event: EventSummary; isShared: boolean }) => (
  <li>
    <Link to={`/events/${event.id}`} className="group flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 hover:bg-rani-50">
      <span className="min-w-0">
        <span className="block font-display text-xl group-hover:underline">{event.title}</span>
        <span className="text-muted">
          {humanize(event.type)} · {formatDayRange(event.startDate, event.endDate)} · {event.venue}
        </span>
      </span>
      <span className="flex items-center gap-3">
        {isShared && <span className="text-sm text-muted">Shared with you</span>}
        <StatusBadge status={event.status} />
      </span>
    </Link>
  </li>
);

const EventsPage = () => {
  const [status, setStatus] = useState('');
  const isPlanner = useCurrentUser()?.role === 'PLANNER';
  const newEventButton = isPlanner && <LinkButton to="/events/new" icon={<CalendarPlus className="size-5" />}>New event</LinkButton>;
  return (
    <>
      <PageHeader title="Events" action={newEventButton} />
      <SelectField label="Status" className="mb-4 max-w-56" options={toOptions(eventStatuses)} emptyLabel="All events" value={status} onChange={({ target }) => setStatus(target.value)} />
      <QueryView query={useListEventsQuery()}>
        {(events) => {
          const shownEvents = events.filter((event) => !status || event.status === status);
          if (shownEvents.length === 0) return <EmptyState title="No events here" action={newEventButton} />;
          return (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">
              {shownEvents.map((event) => (
                <EventRow key={event.id} event={event} isShared={isPlanner && !event.isOwner} />
              ))}
            </ul>
          );
        }}
      </QueryView>
    </>
  );
};

export default EventsPage;
