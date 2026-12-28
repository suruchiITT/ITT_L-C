import type { PublicSchedule } from '@/api/types';
import { formatDay, formatTime } from '@/lib/format';

export const PublicScheduleList = ({ items, fallbackVenue }: { items: PublicSchedule[]; fallbackVenue: string }) => (
  <ol className="divide-y divide-line">
    {items.map(({ title, date, startTime, endTime, venue }) => (
      <li key={title + date + startTime} className="py-4">
        <p className="font-display text-xl">{title}</p>
        <p className="text-muted">{formatDay(date, { weekday: 'long', month: 'long' })}, {formatTime(startTime)} to {formatTime(endTime)}</p>
        <p className="text-muted">{venue || fallbackVenue}</p>
      </li>
    ))}
  </ol>
);
