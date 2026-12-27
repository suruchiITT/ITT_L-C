import type { PeriodCount } from '@/api/types';
import { EmptyState } from '@/components/ui/Feedback';

interface ColumnChartProps {
  /** What one column counts, for example "Tasks completed". */
  measure: string;
  columns: PeriodCount[];
  formatPeriod?: (period: string) => string;
}

/** Rounds the top of the scale up to a whole number that splits evenly in two. */
const findScaleTop = (largest: number): number => {
  const step = 10 ** Math.floor(Math.log10(Math.max(largest, 1)));
  const top = Math.ceil(largest / step) * step;
  return Math.max(2, top % 2 === 0 ? top : top + (step === 1 ? 1 : 0));
};

const Column = ({ label, total, measure, scaleTop }: { label: string; total: number; measure: string; scaleTop: number }) => (
  <li tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center" aria-label={`${label}: ${total} ${measure.toLowerCase()}`}>
    <span className="w-full max-w-6 rounded-t bg-rani-600 group-hover:bg-rani-700" style={{ height: `${(total / scaleTop) * 100}%` }} />
    <span className="pointer-events-none absolute -top-9 z-10 hidden rounded-md bg-aubergine-900 px-2 py-1 text-sm whitespace-nowrap text-white group-hover:block group-focus:block">
      {label}: <strong>{total}</strong>
    </span>
  </li>
);

/** Change over time, one column for each period. Hover or focus a column for its value. */
export const ColumnChart = ({ measure, columns, formatPeriod = String }: ColumnChartProps) => {
  if (columns.length === 0) return <EmptyState title="Nothing to show yet" />;
  const scaleTop = findScaleTop(Math.max(...columns.map(({ total }) => total)));
  return (
    <figure>
      <div className="grid grid-cols-[2rem_1fr] gap-x-2 pt-6">
        <div aria-hidden className="tabular flex h-44 flex-col justify-between text-right text-sm leading-none text-muted">
          <span>{scaleTop}</span>
          <span>{scaleTop / 2}</span>
          <span>0</span>
        </div>
        <ul className="flex h-44 gap-0.5 border-b border-line bg-[linear-gradient(var(--color-line)_1px,transparent_1px)] bg-[length:100%_50%]">
          {columns.map(({ period, total }) => (
            <Column key={period} label={formatPeriod(period)} total={total} measure={measure} scaleTop={scaleTop} />
          ))}
        </ul>
        <div aria-hidden className="col-start-2 mt-1 flex justify-between text-sm text-muted">
          <span>{formatPeriod(columns[0].period)}</span>
          {columns.length > 1 && <span>{formatPeriod(columns[columns.length - 1].period)}</span>}
        </div>
      </div>
    </figure>
  );
};
