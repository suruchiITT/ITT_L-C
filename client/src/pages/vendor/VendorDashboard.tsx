import { Link } from 'react-router-dom';
import { useGetVendorDashboardQuery } from '@/api/dashboardApi';
import type { Booking, Vendor, VendorDashboard as DashboardData } from '@/api/types';
import { BookingRow } from '@/components/BookingRow';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel, StatTile } from '@/components/ui/Panel';
import { countLabel, formatShortMoney } from '@/lib/format';

export const ApprovalNotice = ({ vendor: { status, rejectionReason } }: { vendor: Vendor }) => {
  if (status === 'APPROVED') return null;
  const text =
    status === 'PENDING'
      ? 'Your profile is being checked. Planners can find you as soon as it is approved.'
      : `Your profile needs changes: ${rejectionReason ?? 'please check your details'} Update it and send it again.`;
  return <p className="mb-5 rounded-xl bg-marigold-100 px-5 py-4 text-marigold-700">{text}</p>;
};

const BookingPanel = ({ title, bookings, emptyText }: { title: string; bookings: Booking[]; emptyText: string }) => (
  <Panel title={title}>
    {bookings.length === 0 && <p className="text-muted">{emptyText}</p>}
    <ul className="divide-y divide-line">{bookings.map((booking) => <BookingRow key={booking.id} booking={booking} viewer="VENDOR" />)}</ul>
  </Panel>
);

const DashboardContent = ({ data, vendor }: { data: DashboardData; vendor: Vendor }) => (
  <>
    <ApprovalNotice vendor={vendor} />
    <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label="Requests to answer" value={data.newRequests.length} />
      <StatTile label="Received" value={formatShortMoney(data.earnings.received)} note={`${formatShortMoney(data.earnings.expected)} still to come`} />
      <StatTile label="Rating" value={vendor.ratingCount > 0 ? `${vendor.ratingAverage.toFixed(1)} of 5` : 'None yet'} note={<Link to="/vendor/reviews" className="underline">{countLabel(vendor.ratingCount, 'review')}</Link>} />
      <StatTile label="Open tasks" value={data.openTaskCount} note={<Link to="/my-tasks" className="underline">See my tasks</Link>} />
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <BookingPanel title="Requests to answer" bookings={data.newRequests} emptyText="No new requests." />
      <BookingPanel title="Upcoming bookings" bookings={data.upcomingBookings} emptyText="No confirmed bookings yet." />
    </div>
  </>
);

export const VendorDashboard = () => (
  <QueryView query={useGetVendorDashboardQuery()}>
    {(data) => (
      <>
        <PageHeader title={data.vendor?.businessName ?? 'Welcome to EventCraft'} description="Your requests, bookings and earnings." />
        {data.vendor ? (
          <DashboardContent data={data} vendor={data.vendor} />
        ) : (
          <EmptyState title="Set up your business profile" action={<LinkButton to="/vendor/profile">Create profile</LinkButton>}>
            Tell planners what you offer. We check every profile before it appears in the search.
          </EmptyState>
        )}
      </>
    )}
  </QueryView>
);
