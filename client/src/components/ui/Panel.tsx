import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface PanelProps {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export const Panel = ({ title, action, className, children }: PanelProps) => (
  <section className={cn('min-w-0 rounded-xl border border-line bg-panel p-5', className)}>
    {(title || action) && (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {title && <h2 className="text-lg font-bold">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const PageHeader = ({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0">
      <h1 className="font-display text-3xl leading-tight">{title}</h1>
      {description && <p className="mt-1 max-w-2xl text-muted">{description}</p>}
    </div>
    {action && <div className="flex flex-wrap gap-2">{action}</div>}
  </header>
);

/** One headline number. The label comes first, because that is the question being answered. */
export const StatTile = ({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) => (
  <div className="min-w-0 rounded-xl border border-line bg-panel px-5 py-4">
    <p className="text-sm text-muted">{label}</p>
    <p className="text-2xl font-bold">{value}</p>
    {note && <p className="text-sm text-muted">{note}</p>}
  </div>
);

export const Details = ({ items }: { items: { label: string; value: ReactNode }[] }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {items.map(({ label, value }) => (
      <div key={label} className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="font-medium break-words">{value}</dd>
      </div>
    ))}
  </dl>
);

/** Tables scroll sideways inside their panel on small screens. */
export const TableFrame = ({ label, children }: { label: string; children: ReactNode }) => (
  // "relative" keeps hidden screen-reader labels inside the scroll area.
  <div className="relative overflow-x-auto rounded-xl border border-line bg-panel" role="region" aria-label={label} tabIndex={0}>
    <table className="w-full text-left [&_td]:px-4 [&_td]:py-2.5 [&_th]:px-4 [&_th]:py-2.5 [&_th]:text-sm [&_th]:font-semibold [&_th]:text-muted [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
      {children}
    </table>
  </div>
);
