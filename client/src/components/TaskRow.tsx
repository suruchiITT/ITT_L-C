import type { Task } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { describeDaysLeft, daysUntil, formatDay } from '@/lib/format';

export const isOverdue = ({ status, dueDate }: Task): boolean => status !== 'DONE' && daysUntil(dueDate) < 0;

export const DueDate = ({ task }: { task: Task }) => (
  <span className={cn('text-sm', isOverdue(task) ? 'font-semibold text-danger-600' : 'text-muted')}>
    {isOverdue(task) ? `Overdue since ${formatDay(task.dueDate)}` : `${formatDay(task.dueDate)}, ${describeDaysLeft(daysUntil(task.dueDate)).toLowerCase()}`}
  </span>
);

export const TaskRow = ({ task, isEventShown }: { task: Task; isEventShown?: boolean }) => (
  <li className="flex items-start justify-between gap-3 py-2.5">
    <div className="min-w-0">
      <p className="font-medium break-words">{task.title}</p>
      <p className="text-sm text-muted">
        {isEventShown && task.event && `${task.event.title} · `}
        <DueDate task={task} />
      </p>
    </div>
    <StatusBadge status={task.priority} />
  </li>
);
