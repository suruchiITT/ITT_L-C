import { EmptyState } from '@/components/ui/Feedback';

export interface Bar {
  label: string;
  value: number;
}

interface BarListProps {
  bars: Bar[];
  formatValue?: (value: number) => string;
  emptyText?: string;
}

/** Compares sizes. Each row shows its exact value, so no separate table is needed. */
export const BarList = ({ bars, formatValue = String, emptyText = 'Nothing to show yet' }: BarListProps) => {
  const largest = Math.max(...bars.map(({ value }) => value), 1);
  if (bars.length === 0) return <EmptyState title={emptyText} />;
  return (
    <ul className="space-y-2">
      {bars.map(({ label, value }) => (
        <li key={label} className="group grid grid-cols-[minmax(7rem,10rem)_1fr] items-center gap-3" title={`${label}: ${formatValue(value)}`}>
          <span className="text-sm">{label}</span>
          <span className="flex items-center gap-2">
            {/* The track stops early, so the longest bar still has room for its value. */}
            <span className="block h-4 min-w-0.5 rounded-r bg-rani-600 group-hover:bg-rani-700" style={{ width: `${(value / largest) * 70}%` }} />
            <span className="tabular text-sm font-semibold">{formatValue(value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
};

/** Largest first. */
export const toSortedBars = (counts: Partial<Record<string, number>>, toLabel: (code: string) => string): Bar[] =>
  Object.entries(counts)
    .map(([code, value]) => ({ label: toLabel(code), value: value ?? 0 }))
    .sort((first, second) => second.value - first.value);
