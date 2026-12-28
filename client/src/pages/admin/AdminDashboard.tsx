import { Link } from 'react-router-dom';
import { useGetPlatformAnalyticsQuery } from '@/api/adminApi';
import type { PlatformAnalytics } from '@/api/types';
import { BarList, toSortedBars } from '@/components/charts/BarList';
import { ColumnChart } from '@/components/charts/ColumnChart';
import { QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel, StatTile } from '@/components/ui/Panel';
import { Rating } from '@/components/ui/Rating';
import { formatDay, formatShortMoney, humanize } from '@/lib/format';

const sumCounts = (counts: Partial<Record<string, number>>): number => Object.values(counts).reduce<number>((total, count = 0) => total + count, 0);

const formatMonth = (month: string): string => formatDay(`${month}-01`, { day: undefined, year: '2-digit' });

const AnalyticsContent = ({ data }: { data: PlatformAnalytics }) => (
  <div className="space-y-5">
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label="Planners" value={data.usersByRole.PLANNER ?? 0} />
      <StatTile label="Approved vendors" value={data.vendorsByStatus.APPROVED ?? 0} note={<Link to="/admin/vendors" className="underline">{data.vendorsByStatus.PENDING ?? 0} waiting for approval</Link>} />
      <StatTile label="Events" value={sumCounts(data.eventsByType)} />
      <StatTile label="Value of bookings" value={formatShortMoney(data.bookingValue)} note="Confirmed and completed" />
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="New events each month"><ColumnChart measure="New events" columns={data.eventsPerMonth} formatPeriod={formatMonth} /></Panel>
      <Panel title="Events by type"><BarList bars={toSortedBars(data.eventsByType, humanize)} /></Panel>
      <Panel title="Approved vendors by category"><BarList bars={toSortedBars(data.vendorsByCategory, humanize)} /></Panel>
      <Panel title="Bookings by status"><BarList bars={toSortedBars(data.bookingsByStatus, humanize)} /></Panel>
      <Panel title="Best rated vendors">
        {data.topVendors.length === 0 && <p className="text-muted">No reviews yet.</p>}
        <ol className="divide-y divide-line">
          {data.topVendors.map(({ id, businessName, category, ratingAverage, ratingCount }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span><Link to={`/vendors/${id}`} className="font-semibold hover:underline">{businessName}</Link><span className="block text-sm text-muted">{humanize(category)}</span></span>
              <Rating average={ratingAverage} count={ratingCount} />
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  </div>
);

export const AdminDashboard = () => (
  <>
    <PageHeader title="Platform overview" />
    <QueryView query={useGetPlatformAnalyticsQuery()}>{(data) => <AnalyticsContent data={data} />}</QueryView>
  </>
);
