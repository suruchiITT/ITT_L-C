import { useGetEventAnalyticsQuery } from '@/api/dashboardApi';
import type { EventAnalytics } from '@/api/types';
import { BarList, toSortedBars } from '@/components/charts/BarList';
import { ColumnChart } from '@/components/charts/ColumnChart';
import { RsvpBar } from '@/components/charts/RsvpBar';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { Panel, StatTile, TableFrame } from '@/components/ui/Panel';
import { Rating } from '@/components/ui/Rating';
import { formatMoney, formatShortMoney, humanize } from '@/lib/format';
import { useEventContext } from './EventLayout';

const VendorComparison = ({ vendors }: { vendors: EventAnalytics['vendors'] }) =>
  vendors.length === 0 ? (
    <EmptyState title="No booked vendors to compare yet" />
  ) : (
    <TableFrame label="Booked vendors compared">
      <thead>
        <tr>
          <th scope="col">Vendor</th><th scope="col">Rating</th><th scope="col">Status</th>
          <th scope="col" className="text-right">Agreed</th><th scope="col" className="text-right">Paid</th>
        </tr>
      </thead>
      <tbody>
        {vendors.map((vendor) => (
          <tr key={vendor.bookingId}>
            <td><span className="font-medium">{vendor.vendorName}</span><span className="block text-sm text-muted">{humanize(vendor.category)}</span></td>
            <td><Rating average={vendor.ratingAverage} count={vendor.ratingCount} /></td>
            <td><StatusBadge status={vendor.status} /></td>
            <td className="tabular text-right">{formatMoney(vendor.agreedPrice)}</td>
            <td className="tabular text-right">{formatMoney(vendor.paid)}</td>
          </tr>
        ))}
      </tbody>
    </TableFrame>
  );

const ReportContent = ({ data: { budget, rsvp, tasks, vendors } }: { data: EventAnalytics }) => {
  const spentByCategory = Object.fromEntries(budget.categories.filter(({ spent }) => spent > 0).map(({ category, spent }) => [category, spent]));
  const costPerGuest = rsvp.expectedHeadcount > 0 ? formatMoney((budget.totalSpent + budget.totalCommitted) / rsvp.expectedHeadcount) : 'Not known yet';
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Budget spent" value={`${budget.utilizationPercentage}%`} note={`${formatShortMoney(budget.totalSpent)} of ${formatShortMoney(budget.totalBudget)}`} />
        <StatTile label="Cost per person coming" value={costPerGuest} note="Spent and promised" />
        <StatTile label="Guests who answered" value={`${rsvp.responseRate}%`} />
        <StatTile label="Tasks finished" value={`${tasks.completionRate}%`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Spent by category"><BarList bars={toSortedBars(spentByCategory, humanize)} formatValue={formatMoney} emptyText="Nothing spent yet" /></Panel>
        <Panel title="Tasks finished each week"><ColumnChart measure="Tasks finished" columns={tasks.completedPerWeek} formatPeriod={(week) => `Week ${Number(week.split('W')[1])}`} /></Panel>
        <Panel title="Guest answers"><RsvpBar {...rsvp} /></Panel>
        <Panel title="Meals chosen"><BarList bars={toSortedBars(rsvp.mealPreferences, humanize)} emptyText="No meals chosen yet" /></Panel>
      </div>
      <h2 className="text-lg font-bold">Booked vendors</h2>
      <VendorComparison vendors={vendors} />
    </div>
  );
};

const ReportsPage = () => {
  const { event } = useEventContext();
  return <QueryView query={useGetEventAnalyticsQuery(event.id)}>{(data) => <ReportContent data={data} />}</QueryView>;
};

export default ReportsPage;
