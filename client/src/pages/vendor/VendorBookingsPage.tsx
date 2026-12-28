import { useState } from 'react';
import type { BookingStatus } from '@/api/types';
import { useListVendorBookingsQuery } from '@/api/vendorApi';
import { BookingRow } from '@/components/BookingRow';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField } from '@/components/ui/Fields';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { toOptions } from '@/lib/options';

const bookingStatuses: BookingStatus[] = ['REQUESTED', 'QUOTED', 'NEGOTIATING', 'CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED', 'CANCELLED'];

const VendorBookingsPage = () => {
  const [status, setStatus] = useState<BookingStatus | ''>('');
  return (
    <>
      <PageHeader title="Bookings" />
      <SelectField label="Status" className="mb-4 max-w-56" options={toOptions(bookingStatuses)} emptyLabel="All bookings" value={status} onChange={({ target }) => setStatus(target.value as BookingStatus | '')} />
      <QueryView query={useListVendorBookingsQuery(status)}>
        {(bookings) =>
          bookings.length === 0 ? (
            <EmptyState title="No bookings here">New requests from planners appear on this page.</EmptyState>
          ) : (
            <Panel><ul className="divide-y divide-line">{bookings.map((booking) => <BookingRow key={booking.id} booking={booking} viewer="VENDOR" />)}</ul></Panel>
          )
        }
      </QueryView>
    </>
  );
};

export default VendorBookingsPage;
