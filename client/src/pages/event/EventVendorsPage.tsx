import { Search } from 'lucide-react';
import type { Booking } from '@/api/types';
import { useListEventBookingsQuery } from '@/api/vendorApi';
import { BookingRow } from '@/components/BookingRow';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { Panel } from '@/components/ui/Panel';
import { useEventContext } from './EventLayout';

const groups: { title: string; statuses: Booking['status'][] }[] = [
  { title: 'Booked', statuses: ['CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED'] },
  { title: 'In discussion', statuses: ['REQUESTED', 'QUOTED', 'NEGOTIATING'] },
  { title: 'Cancelled', statuses: ['CANCELLED'] },
];

const EventVendorsPage = () => {
  const { event, canEdit } = useEventContext();
  const findButton = canEdit && (
    <LinkButton to={`/vendors?eventId=${event.id}`} icon={<Search className="size-5" />}>Find vendors</LinkButton>
  );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Ask several vendors for a quote, then confirm one per category.</p>
        {findButton}
      </div>
      <QueryView query={useListEventBookingsQuery(event.id)}>
        {(bookings) =>
          bookings.length === 0 ? (
            <EmptyState title="No vendors yet" action={findButton}>Search approved vendors and send your first request.</EmptyState>
          ) : (
            <div className="space-y-5">
              {groups
                .map(({ title, statuses }) => ({ title, bookings: bookings.filter(({ status }) => statuses.includes(status)) }))
                .filter((group) => group.bookings.length > 0)
                .map((group) => (
                  <Panel key={group.title} title={`${group.title} (${group.bookings.length})`}>
                    <ul className="divide-y divide-line">
                      {group.bookings.map((booking) => <BookingRow key={booking.id} booking={booking} viewer="PLANNER" />)}
                    </ul>
                  </Panel>
                ))}
            </div>
          )
        }
      </QueryView>
    </>
  );
};

export default EventVendorsPage;
