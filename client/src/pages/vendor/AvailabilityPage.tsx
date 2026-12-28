import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { VendorAvailability } from '@/api/types';
import { useGetAvailabilityQuery, useGetOwnVendorQuery, useUpdateAvailabilityMutation } from '@/api/vendorApi';
import { IconButton } from '@/components/ui/Button';
import { QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { formatDay, toDateInput, todayInput } from '@/lib/format';

const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** All days of the month, with empty places first so that the 1st falls on the right weekday. */
const listMonthDays = (year: number, month: number): (string | null)[] => {
  const emptyPlaces = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days = Array.from({ length: dayCount }, (_, index) => toDateInput(new Date(Date.UTC(year, month, index + 1))));
  return [...Array<null>(emptyPlaces).fill(null), ...days];
};

interface DayButtonProps {
  day: string;
  isBlocked: boolean;
  isBooked: boolean;
  isDisabled: boolean;
  onToggle: () => void;
}

const DayButton = ({ day, isBlocked, isBooked, isDisabled, onToggle }: DayButtonProps) => (
  <button
    type="button" aria-pressed={isBlocked} disabled={isDisabled || day < todayInput()} onClick={onToggle}
    aria-label={`${formatDay(day)}${isBooked ? ', has a booking' : ''}${isBlocked ? ', not available' : ''}`}
    className={cn('flex aspect-square flex-col items-center justify-center rounded-lg border border-line text-lg hover:border-rani-500 disabled:cursor-not-allowed disabled:opacity-45', isBlocked && 'border-aubergine-900 bg-aubergine-900 text-white')}
  >
    {Number(day.slice(8))}
    <span className={cn('h-1.5 w-6 rounded-full', isBooked && 'bg-marigold-400')} aria-hidden />
  </button>
);

const useMonth = () => {
  const [year, month] = todayInput().split('-').map(Number);
  const [firstDay, setFirstDay] = useState(() => new Date(Date.UTC(year, month - 1, 1)));
  const changeMonth = (step: number) => setFirstDay(new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + step, 1)));
  return { firstDay, changeMonth };
};

const Calendar = ({ blockedDates, bookedDates }: VendorAvailability) => {
  const { firstDay, changeMonth } = useMonth();
  const [updateAvailability] = useUpdateAvailabilityMutation();
  const { run, isBusy } = useAction();
  const blockedDays = blockedDates.map(toDateInput);
  const bookedDays = bookedDates.map(toDateInput);
  const toggleDay = (day: string) => {
    const newDays = blockedDays.includes(day) ? blockedDays.filter((blockedDay) => blockedDay !== day) : [...blockedDays, day];
    void run(() => updateAvailability(newDays).unwrap());
  };
  return (
    <Panel className="max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <IconButton label="Previous month" icon={<ChevronLeft className="size-5" />} onClick={() => changeMonth(-1)} />
        <h2 className="font-display text-2xl" aria-live="polite">{firstDay.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
        <IconButton label="Next month" icon={<ChevronRight className="size-5" />} onClick={() => changeMonth(1)} />
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {weekDays.map((name) => <span key={name} className="text-sm text-muted">{name}</span>)}
        {listMonthDays(firstDay.getUTCFullYear(), firstDay.getUTCMonth()).map((day, index) =>
          day ? <DayButton key={day} day={day} isBlocked={blockedDays.includes(day)} isBooked={bookedDays.includes(day)} isDisabled={isBusy} onToggle={() => toggleDay(day)} /> : <span key={index} />,
        )}
      </div>
      <p className="mt-4 flex flex-wrap gap-5 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="size-4 rounded bg-aubergine-900" aria-hidden />Not available</span>
        <span className="flex items-center gap-2"><span className="h-1.5 w-6 rounded-full bg-marigold-400" aria-hidden />Has a booking</span>
      </p>
    </Panel>
  );
};

const AvailabilityPage = () => {
  const vendorQuery = useGetOwnVendorQuery();
  const availabilityQuery = useGetAvailabilityQuery(vendorQuery.data?.id ?? '', { skip: !vendorQuery.data });
  return (
    <>
      <PageHeader title="Availability" description="Click the days on which you do not work. Planners cannot request those days." />
      <QueryView query={vendorQuery}>{() => <QueryView query={availabilityQuery}>{(availability) => <Calendar {...availability} />}</QueryView>}</QueryView>
    </>
  );
};

export default AvailabilityPage;
