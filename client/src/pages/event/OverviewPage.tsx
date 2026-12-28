import { Link } from 'react-router-dom';
import { useGetEventDashboardQuery } from '@/api/dashboardApi';
import type { EventDashboard, SubEvent } from '@/api/types';
import { ActivityList } from '@/components/ActivityList';
import { BookingRow, PaymentRow } from '@/components/BookingRow';
import { Meter } from '@/components/charts/Meter';
import { RsvpBar } from '@/components/charts/RsvpBar';
import { TaskRow } from '@/components/TaskRow';
import { QueryView } from '@/components/ui/Feedback';
import { Panel } from '@/components/ui/Panel';
import { formatDay, formatMoney, formatShortMoney, formatTime } from '@/lib/format';
import { useEventContext } from './EventLayout';

const PanelLink = ({ to, children }: { to: string; children: string }) => (
  <Link to={to} className="font-semibold text-rani-700 hover:underline">
    {children}
  </Link>
);

const BudgetPanel = ({ budget }: { budget: EventDashboard['budget'] }) => (
  <Panel title="Budget" action={<PanelLink to="budget">Open budget</PanelLink>}>
    <p className="text-2xl font-bold">{formatMoney(budget.totalSpent)}</p>
    <p className="mb-3 text-muted">
      spent of {formatShortMoney(budget.totalBudget)}, {formatShortMoney(budget.totalCommitted)} more promised to vendors
    </p>
    <Meter label="Budget used" percentage={budget.utilizationPercentage} />
  </Panel>
);

const GuestPanel = ({ rsvp }: { rsvp: EventDashboard['rsvp'] }) => (
  <Panel title="Guests" action={<PanelLink to="guests">Open guest list</PanelLink>}>
    <p className="text-2xl font-bold">{rsvp.expectedHeadcount} people coming</p>
    <p className="mb-3 text-muted">
      {rsvp.totalInvited} invitations, {rsvp.responseRate}% answered
    </p>
    <RsvpBar {...rsvp} />
  </Panel>
);

const CeremonyList = ({ subEvents }: { subEvents: SubEvent[] }) => (
  <Panel title="Ceremonies" action={<PanelLink to="schedule">Edit ceremonies</PanelLink>}>
    {subEvents.length === 0 && <p className="text-muted">No ceremonies yet.</p>}
    <ol className="divide-y divide-line">
      {subEvents.map(({ id, title, date, startTime, endTime }) => (
        <li key={id} className="flex justify-between gap-4 py-2.5">
          <span className="font-medium">{title}</span>
          <span className="text-right text-sm text-muted">
            {formatDay(date, { weekday: 'short', year: undefined })}
            <br />
            {formatTime(startTime)} to {formatTime(endTime)}
          </span>
        </li>
      ))}
    </ol>
  </Panel>
);

const OverviewContent = ({ data }: { data: EventDashboard }) => {
  const nextTasks = [...data.tasks.overdue, ...data.tasks.upcoming].slice(0, 5);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <BudgetPanel budget={data.budget} />
      <GuestPanel rsvp={data.rsvp} />
      <Panel title={`Tasks (${data.tasks.pendingCount} open)`} action={<PanelLink to="tasks">Open tasks</PanelLink>}>
        {nextTasks.length === 0 && <p className="text-muted">Everything is done.</p>}
        <ul className="divide-y divide-line">{nextTasks.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
      </Panel>
      <CeremonyList subEvents={data.subEvents} />
      <Panel title="Vendor requests in progress" action={<PanelLink to="vendors">All vendors</PanelLink>}>
        {data.bookings.awaitingAnswer.length === 0 && <p className="text-muted">No open requests.</p>}
        <ul className="divide-y divide-line">
          {data.bookings.awaitingAnswer.map((booking) => <BookingRow key={booking.id} booking={booking} viewer="PLANNER" />)}
        </ul>
      </Panel>
      <Panel title="Next payments">
        {data.budget.pendingPayments.length === 0 && <p className="text-muted">No payments are due.</p>}
        <ul className="divide-y divide-line">
          {data.budget.pendingPayments.slice(0, 5).map((payment) => <PaymentRow key={payment.milestoneId} payment={payment} />)}
        </ul>
      </Panel>
      <Panel title="Recent activity" className="lg:col-span-2">
        <ActivityList items={data.recentActivity} />
      </Panel>
    </div>
  );
};

const OverviewPage = () => {
  const { event } = useEventContext();
  return <QueryView query={useGetEventDashboardQuery(event.id)}>{(data) => <OverviewContent data={data} />}</QueryView>;
};

export default OverviewPage;
