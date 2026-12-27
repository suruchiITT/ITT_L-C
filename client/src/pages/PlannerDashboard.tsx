import { CalendarPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useGetPlannerDashboardQuery } from '@/api/dashboardApi';
import type { EventCard as EventCardData, PlannerDashboard as DashboardData } from '@/api/types';
import { useCurrentUser } from '@/app/store';
import { ActivityList } from '@/components/ActivityList';
import { BookingRow, PaymentRow } from '@/components/BookingRow';
import { Meter } from '@/components/charts/Meter';
import { TaskRow } from '@/components/TaskRow';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel, StatTile } from '@/components/ui/Panel';
import { countLabel, describeDaysLeft, formatDayRange, formatShortMoney } from '@/lib/format';

const EventCard = ({ event }: { event: EventCardData }) => (
  <Link to={`/events/${event.id}`} className="group block overflow-hidden rounded-xl border border-line bg-panel hover:border-rani-500">
    <div className="toran bg-aubergine-900" aria-hidden />
    <div className="p-5">
      <p className="font-semibold text-rani-700">{describeDaysLeft(event.daysLeft)}</p>
      <h3 className="mt-0.5 font-display text-2xl leading-tight group-hover:underline">{event.title}</h3>
      <p className="mt-1 text-sm text-muted">
        {formatDayRange(event.startDate, event.endDate)}
        <br />
        {event.venue}
      </p>
      <div className="mt-4 mb-1.5 flex justify-between text-sm">
        <span className="text-muted">Budget used</span>
        <span className="font-semibold">
          {formatShortMoney(event.totalSpent)} of {formatShortMoney(event.totalBudget)}
        </span>
      </div>
      <Meter label="Budget used" percentage={event.budgetUsedPercentage} />
      <p className="mt-3 text-sm text-muted">
        {event.totalInvited > 0 ? `${countLabel(event.totalInvited, 'invitation')}, ${countLabel(event.attending, 'person', 'people')} coming` : 'No guests added yet'}
      </p>
    </div>
  </Link>
);

const TaskPanel = ({ tasks }: { tasks: DashboardData['tasks'] }) => (
  <Panel title="Tasks to do next" action={<Link to="/my-tasks" className="font-semibold text-rani-700 hover:underline">My tasks</Link>}>
    {tasks.overdue.length + tasks.upcoming.length === 0 && <p className="text-muted">No open tasks.</p>}
    <ul className="divide-y divide-line">
      {[...tasks.overdue, ...tasks.upcoming].slice(0, 6).map((task) => (
        <TaskRow key={task.id} task={task} isEventShown />
      ))}
    </ul>
  </Panel>
);

const DashboardContent = ({ data }: { data: DashboardData }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile label="Upcoming events" value={data.events.length} />
      <StatTile label="Open tasks" value={data.tasks.pendingCount} note={data.tasks.overdueCount > 0 ? `${data.tasks.overdueCount} overdue` : 'None overdue'} />
      <StatTile label="Vendors booked" value={data.bookings.activeCount} />
      <StatTile label="Open requests" value={data.bookings.awaitingAnswer.length} note="Not agreed yet" />
    </div>
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {data.events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
    <div className="grid gap-5 lg:grid-cols-2">
      <TaskPanel tasks={data.tasks} />
      <Panel title="Vendor requests in progress">
        {data.bookings.awaitingAnswer.length === 0 && <p className="text-muted">No open requests.</p>}
        <ul className="divide-y divide-line">
          {data.bookings.awaitingAnswer.map((booking) => (
            <BookingRow key={booking.id} booking={booking} viewer="PLANNER" />
          ))}
        </ul>
      </Panel>
      <Panel title="Next payments">
        {data.pendingPayments.length === 0 && <p className="text-muted">No payments are due.</p>}
        <ul className="divide-y divide-line">
          {data.pendingPayments.map((payment) => (
            <PaymentRow key={payment.milestoneId} payment={payment} />
          ))}
        </ul>
      </Panel>
      <Panel title="Recent activity">
        <ActivityList items={data.recentActivity.slice(0, 6)} />
      </Panel>
    </div>
  </div>
);

export const PlannerDashboard = () => {
  const user = useCurrentUser();
  const newEventButton = <LinkButton to="/events/new" icon={<CalendarPlus className="size-5" />}>New event</LinkButton>;
  return (
    <>
      <PageHeader title={`Namaste, ${user?.name.split(' ')[0]}`} description="Here is what needs your attention." action={newEventButton} />
      <QueryView query={useGetPlannerDashboardQuery()}>
        {(data) =>
          data.events.length > 0 ? (
            <DashboardContent data={data} />
          ) : (
            <EmptyState title="Plan your first event" action={newEventButton}>
              Choose a type and we will prepare a checklist, a budget split and the usual ceremonies.
            </EmptyState>
          )
        }
      </QueryView>
    </>
  );
};
