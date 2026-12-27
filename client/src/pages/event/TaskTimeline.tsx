import { useListTimelineQuery } from '@/api/planningApi';
import type { Task } from '@/api/types';
import { isOverdue } from '@/components/TaskRow';
import { QueryView } from '@/components/ui/Feedback';
import { cn } from '@/lib/cn';
import { formatDay, humanize, todayInput } from '@/lib/format';

type TimelineTask = Task & { startDate: string };

interface Scale {
  toPosition: (date: string) => number;
  months: { label: string; position: number }[];
  today: number;
}

const listMonthStarts = (from: number, to: number): string[] => {
  const months: string[] = [];
  const cursor = new Date(from);
  cursor.setUTCDate(1);
  for (cursor.setUTCMonth(cursor.getUTCMonth() + 1); cursor.getTime() < to; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) months.push(cursor.toISOString());
  return months;
};

/** Turns dates into percentages between the first start and the last due date. */
const createScale = (tasks: TimelineTask[]): Scale => {
  const first = Math.min(...tasks.map(({ startDate }) => Date.parse(startDate)));
  const last = Math.max(...tasks.map(({ dueDate }) => Date.parse(dueDate)), first + 86_400_000);
  const toPosition = (date: string) => ((Date.parse(date) - first) / (last - first)) * 100;
  const months = listMonthStarts(first, last).map((date) => ({ label: formatDay(date, { day: undefined, year: undefined }), position: toPosition(date) }));
  return { toPosition, months, today: toPosition(todayInput()) };
};

const barColor = (task: Task): string => {
  if (task.status === 'DONE') return 'bg-leaf-600';
  return isOverdue(task) ? 'bg-danger-600' : 'bg-rani-600';
};

const TimelineRow = ({ task, scale, onOpen }: { task: TimelineTask; scale: Scale; onOpen: (task: Task) => void }) => {
  const [start, end] = [scale.toPosition(task.startDate), scale.toPosition(task.dueDate)];
  const description = `${task.title}: ${formatDay(task.startDate)} to ${formatDay(task.dueDate)}, ${humanize(task.status).toLowerCase()}`;
  return (
    <li className="grid grid-cols-[12rem_1fr] items-center gap-3">
      <span className="truncate py-1.5 text-sm" title={task.title}>{task.title}</span>
      <span className="relative h-6">
        <button
          type="button" aria-label={description} title={description} onClick={() => onOpen(task)}
          className={cn('absolute top-1 h-4 min-w-2 rounded hover:opacity-80', barColor(task))} style={{ left: `${start}%`, width: `${Math.max(1, end - start)}%` }}
        />
      </span>
    </li>
  );
};

const legend = [
  { label: 'Open', color: 'bg-rani-600' },
  { label: 'Overdue', color: 'bg-danger-600' },
  { label: 'Done', color: 'bg-leaf-600' },
];

const TimelineChart = ({ tasks, onOpen }: { tasks: TimelineTask[]; onOpen: (task: Task) => void }) => {
  const scale = createScale(tasks);
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-panel p-5">
      <ul className="mb-3 flex flex-wrap gap-5 text-sm text-muted">
        {legend.map(({ label, color }) => <li key={label} className="flex items-center gap-2"><span className={cn('h-3 w-5 rounded', color)} aria-hidden />{label}</li>)}
      </ul>
      <div className="relative min-w-2xl">
        <div className="relative ml-51 h-6 border-b border-line text-sm text-muted" aria-hidden>
          {scale.months.map(({ label, position }) => <span key={position} className="absolute border-l border-line pl-1" style={{ left: `${position}%` }}>{label}</span>)}
        </div>
        <ul className="pt-1">{tasks.map((task) => <TimelineRow key={task.id} task={task} scale={scale} onOpen={onOpen} />)}</ul>
        {scale.today >= 0 && scale.today <= 100 && (
          <div className="pointer-events-none absolute inset-y-0 right-0 left-51" aria-hidden>
            <span className="absolute inset-y-6 border-l-2 border-dashed border-ink/60" style={{ left: `${scale.today}%` }} />
            <span className="absolute -bottom-1 -translate-x-1/2 text-sm font-semibold" style={{ left: `${scale.today}%` }}>Today</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const TaskTimeline = ({ eventId, onOpen }: { eventId: string; onOpen: (task: Task) => void }) => (
  <QueryView query={useListTimelineQuery(eventId)}>{(tasks) => <TimelineChart tasks={tasks} onOpen={onOpen} />}</QueryView>
);
