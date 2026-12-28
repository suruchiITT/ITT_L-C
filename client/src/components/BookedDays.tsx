import type { VendorAvailability } from '@/api/types';
import { daysUntil, formatDay } from '@/lib/format';

/** Upcoming days on which the vendor already works or does not work. */
export const BookedDays = ({ blockedDates, bookedDates }: VendorAvailability) => {
  const upcomingDays = [...new Set([...blockedDates, ...bookedDates])].filter((date) => daysUntil(date) >= 0).sort();
  if (upcomingDays.length === 0) return <p className="text-muted">No busy days in the calendar.</p>;
  return (
    <>
      <p className="mb-2 text-muted">Busy on</p>
      <ul className="flex flex-wrap gap-2">
        {upcomingDays.slice(0, 30).map((date) => <li key={date} className="rounded-md bg-surface px-2 py-1 text-sm">{formatDay(date)}</li>)}
      </ul>
    </>
  );
};
