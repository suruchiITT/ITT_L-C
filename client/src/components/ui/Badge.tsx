import { cn } from '@/lib/cn';
import { humanize } from '@/lib/format';

type Tone = 'neutral' | 'progress' | 'good' | 'bad';

const toneStyles: Record<Tone, string> = {
  neutral: 'bg-surface text-muted ring-1 ring-line ring-inset',
  progress: 'bg-marigold-100 text-marigold-700',
  good: 'bg-leaf-100 text-leaf-700',
  bad: 'bg-danger-100 text-danger-600',
};

const toneByStatus: Record<string, Tone> = {
  QUOTED: 'progress', NEGOTIATING: 'progress', IN_PROGRESS: 'progress', HIGH: 'progress',
  CONFIRMED: 'good', CONTRACT_SIGNED: 'good', DEPOSIT_PAID: 'good', COMPLETED: 'good', DONE: 'good', ATTENDING: 'good',
  APPROVED: 'good', PAID: 'good', ACTIVE: 'good',
  CANCELLED: 'bad', DECLINED: 'bad', REJECTED: 'bad', BLOCKED: 'bad', SUSPENDED: 'bad', URGENT: 'bad', OVERDUE: 'bad',
};

export const Badge = ({ tone = 'neutral', children, className }: { tone?: Tone; children: string; className?: string }) => (
  <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap', toneStyles[tone], className)}>{children}</span>
);

export const StatusBadge = ({ status, label }: { status: string; label?: string }) => (
  <Badge tone={toneByStatus[status]}>{label ?? humanize(status)}</Badge>
);
