import { cn } from '@/lib/cn';

interface MeterProps {
  label: string;
  /** Used share in percent; it may be above 100. */
  percentage: number;
  className?: string;
}

/** How much of something is used. The unfilled part is a lighter step of the same colour. */
export const Meter = ({ label, percentage, className }: MeterProps) => {
  const isOver = percentage > 100;
  return (
    <div
      role="meter" aria-label={label} aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}
      aria-valuetext={`${Math.round(percentage)}%`}
      className={cn('h-2 overflow-hidden rounded-full', isOver ? 'bg-danger-100' : 'bg-rani-100', className)}
    >
      <div className={cn('h-full rounded-full', isOver ? 'bg-danger-600' : 'bg-rani-600')} style={{ width: `${Math.min(100, percentage)}%` }} />
    </div>
  );
};
