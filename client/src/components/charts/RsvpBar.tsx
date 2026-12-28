import type { RsvpSummary } from '@/api/types';
import { cn } from '@/lib/cn';

/** One bar split into the three answers, with a legend that also gives the numbers. */
export const RsvpBar = ({ attending, declined, pending }: Pick<RsvpSummary, 'attending' | 'declined' | 'pending'>) => {
  // Checked with a colour-blindness validator; grey means "no answer yet".
  const parts = [
    { label: 'Coming', count: attending, color: 'bg-[#1a9c74]' },
    { label: 'Not coming', count: declined, color: 'bg-rani-600' },
    { label: 'No answer yet', count: pending, color: 'bg-[#cfc7cf]' },
  ];
  return (
    <div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {parts.filter(({ count }) => count > 0).map(({ label, count, color }) => (
          <span key={label} className={color} style={{ flexGrow: count, flexBasis: 0 }} title={`${label}: ${count}`} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {parts.map(({ label, count, color }) => (
          <li key={label} className="flex items-center gap-2">
            <span className={cn('size-2.5 rounded-full', color)} aria-hidden />
            <span className="text-sm text-muted">{label}</span>
            <span className="font-semibold">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
