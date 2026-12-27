import { Phone, Printer } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetDayPlanQuery } from '@/api/dashboardApi';
import type { Booking, DayPlan } from '@/api/types';
import { useMoveBookingMutation } from '@/api/vendorApi';
import { TaskRow } from '@/components/TaskRow';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { formatDay, formatMoment, formatTime, humanize, toDateInput } from '@/lib/format';
import { useEventContext } from './EventLayout';
import { ScheduleItems } from './ScheduleItems';

const PhoneLink = ({ phone }: { phone?: string }) =>
  phone ? (
    <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 font-semibold text-rani-700 hover:underline">
      <Phone className="size-4" aria-hidden /> {phone}
    </a>
  ) : null;

const VendorArrival = ({ booking, canEdit }: { booking: Booking; canEdit: boolean }) => {
  const [moveBooking] = useMoveBookingMutation();
  const { run, isBusy } = useAction();
  const isCheckedIn = Boolean(booking.checkedInAt);
  const toggleCheckIn = () => run(() => moveBooking({ bookingId: booking.id, step: 'check-in', body: { isCheckedIn: !isCheckedIn } }).unwrap());
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <p className="font-semibold">{booking.vendor?.businessName}</p>
        <p className="text-sm text-muted">{humanize(booking.category)}</p>
        <PhoneLink phone={booking.vendor?.phone} />
      </div>
      <div className="flex items-center gap-2">
        {booking.checkedInAt && <Badge tone="good">{`Arrived ${formatMoment(booking.checkedInAt)}`}</Badge>}
        {canEdit && booking.status !== 'COMPLETED' && (
          <Button size="small" variant={isCheckedIn ? 'ghost' : 'primary'} isBusy={isBusy} className="no-print" onClick={() => void toggleCheckIn()}>
            {isCheckedIn ? 'Undo' : 'Check in'}
          </Button>
        )}
      </div>
    </li>
  );
};

const DayTimeline = ({ plan }: { plan: DayPlan }) => {
  const { event, canEdit } = useEventContext();
  if (plan.subEvents.length === 0) return <EmptyState title="Nothing is planned for this day">Choose another day above.</EmptyState>;
  return (
    <div className="space-y-5">
      {plan.subEvents.map((subEvent) => (
        <Panel key={subEvent.id} title={subEvent.title} action={<span className="text-muted">{formatTime(subEvent.startTime)} to {formatTime(subEvent.endTime)}</span>}>
          <p className="text-muted">{subEvent.venue || event.venue}</p>
          {subEvent.scheduleItems.length === 0 ? (
            <p className="mt-2 text-muted">No minute-by-minute plan yet. <Link to="../schedule" className="font-semibold text-rani-700 underline">Add one</Link></p>
          ) : (
            <ScheduleItems eventId={event.id} subEvent={subEvent} canEdit={canEdit} isLive />
          )}
        </Panel>
      ))}
    </div>
  );
};

const DayContacts = ({ plan, canEdit }: { plan: DayPlan; canEdit: boolean }) => (
  <div className="space-y-5">
    <Panel title="Vendor arrivals">
      {plan.bookings.length === 0 && <p className="text-muted">No confirmed vendors for this day.</p>}
      <ul className="divide-y divide-line">
        {plan.bookings.map((booking) => <VendorArrival key={booking.id} booking={booking} canEdit={canEdit} />)}
      </ul>
    </Panel>
    <Panel title="Emergency contacts">
      {plan.emergencyContacts.length === 0 && <p className="text-muted">Add contacts in the event settings.</p>}
      <ul className="space-y-3">
        {plan.emergencyContacts.map(({ name, role, phone }) => (
          <li key={phone + name}><span className="font-semibold">{name}</span> <span className="text-muted">({role})</span><br /><PhoneLink phone={phone} /></li>
        ))}
      </ul>
    </Panel>
    <Panel title="Tasks still open">
      {plan.tasks.length === 0 && <p className="text-muted">Everything is done.</p>}
      <ul className="divide-y divide-line">{plan.tasks.slice(0, 8).map((task) => <TaskRow key={task.id} task={task} />)}</ul>
    </Panel>
  </div>
);

const DayOfPage = () => {
  const { event, canEdit } = useEventContext();
  const [day, setDay] = useState<string>();
  return (
    <QueryView query={useGetDayPlanQuery({ eventId: event.id, day })}>
      {(plan) => (
        <>
          <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-3">
            <TextField label="Day" type="date" min={toDateInput(event.startDate)} max={toDateInput(event.endDate)} value={toDateInput(plan.day)} onChange={({ target }) => target.value && setDay(target.value)} />
            <Button variant="secondary" icon={<Printer className="size-4" />} onClick={() => window.print()}>Print this plan</Button>
          </div>
          <h2 className="mb-4 font-display text-2xl">{formatDay(plan.day, { weekday: 'long', month: 'long' })}</h2>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <DayTimeline plan={plan} />
            <DayContacts plan={plan} canEdit={canEdit} />
          </div>
        </>
      )}
    </QueryView>
  );
};

export default DayOfPage;
