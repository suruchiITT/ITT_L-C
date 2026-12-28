import { useParams } from 'react-router-dom';
import { useGetSharedEventQuery } from '@/api/eventApi';
import { InviteLayout } from '@/components/layout/PublicLayout';
import { PublicScheduleList } from '@/components/PublicScheduleList';
import { QueryView } from '@/components/ui/Feedback';
import { Panel } from '@/components/ui/Panel';
import { formatDayRange } from '@/lib/format';

const SharedEventPage = () => {
  const { shareCode = '' } = useParams();
  return (
    <InviteLayout>
      <QueryView query={useGetSharedEventQuery(shareCode)}>
        {(event) => (
          <>
            <header className="text-center">
              <h1 className="font-display text-5xl leading-tight">{event.title}</h1>
              <p className="mt-3 text-xl">{formatDayRange(event.startDate, event.endDate)}</p>
              <p className="text-xl text-muted">{event.venue}</p>
              {event.hostName && <p className="mt-2 text-muted">Hosted by {event.hostName}</p>}
              {event.description && <p className="mx-auto mt-6 max-w-lg text-lg">{event.description}</p>}
            </header>
            {event.schedule.length > 0 && <Panel title="Programme" className="mt-10"><PublicScheduleList items={event.schedule} fallbackVenue={event.venue} /></Panel>}
          </>
        )}
      </QueryView>
    </InviteLayout>
  );
};

export default SharedEventPage;
