import { Flag } from 'lucide-react';
import { type DragEvent, useState } from 'react';
import type { Task, TaskStatus } from '@/api/types';
import { DueDate } from '@/components/TaskRow';
import { StatusBadge } from '@/components/ui/Badge';
import { SelectField } from '@/components/ui/Fields';
import { cn } from '@/lib/cn';
import { countLabel, humanize } from '@/lib/format';
import { taskStatuses, toOptions } from '@/lib/options';

export interface TaskViewProps {
  tasks: Task[];
  onOpen: (task: Task) => void;
  /** Missing when the user may only look. */
  onMove?: (task: Task, status: TaskStatus) => void;
}

const TaskCard = ({ task, onOpen, onMove }: Omit<TaskViewProps, 'tasks'> & { task: Task }) => (
  <li
    draggable={Boolean(onMove)} onDragStart={({ dataTransfer }) => dataTransfer.setData('text/plain', task.id)}
    className={cn('rounded-lg border border-line bg-panel p-3', onMove && 'cursor-grab active:cursor-grabbing')}
  >
    <button type="button" className="w-full text-left font-semibold hover:text-rani-700 hover:underline" onClick={() => onOpen(task)}>
      {task.isMilestone && <Flag className="mr-1 inline size-4 text-marigold-700" aria-label="Milestone" />}
      {task.title}
    </button>
    <p className="mt-1"><DueDate task={task} /></p>
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
      <StatusBadge status={task.priority} />
      {task.assignee?.name}
      {task.dependencies.length > 0 && <span>waits for {countLabel(task.dependencies.length, 'task')}</span>}
    </div>
    {onMove && (
      <SelectField label={`Status of ${task.title}`} isLabelHidden className="mt-2" options={toOptions(taskStatuses)} value={task.status} onChange={({ target }) => onMove(task, target.value as TaskStatus)} />
    )}
  </li>
);

const BoardColumn = ({ status, tasks, onDropTask, ...cardProps }: TaskViewProps & { status: TaskStatus; onDropTask: (taskId: string) => void }) => {
  const [isOver, setIsOver] = useState(false);
  const handleDrop = (dropEvent: DragEvent) => {
    dropEvent.preventDefault();
    setIsOver(false);
    onDropTask(dropEvent.dataTransfer.getData('text/plain'));
  };
  const handleDragOver = (dragEvent: DragEvent) => {
    if (!cardProps.onMove) return;
    dragEvent.preventDefault();
    setIsOver(true);
  };
  return (
    <section
      aria-label={humanize(status)} onDragOver={handleDragOver} onDragLeave={() => setIsOver(false)} onDrop={handleDrop}
      className={cn('w-72 shrink-0 rounded-xl bg-line/50 p-3 xl:w-auto', isOver && 'outline-3 outline-rani-500')}
    >
      <h2 className="mb-3 flex justify-between font-bold">{humanize(status)} <span className="text-muted">{tasks.length}</span></h2>
      <ul className="space-y-3">{tasks.map((task) => <TaskCard key={task.id} task={task} {...cardProps} />)}</ul>
    </section>
  );
};

export const TaskBoard = ({ tasks, onOpen, onMove }: TaskViewProps) => {
  const dropTask = (status: TaskStatus) => (taskId: string) => {
    const task = tasks.find(({ id }) => id === taskId);
    if (task && task.status !== status) onMove?.(task, status);
  };
  return (
    <div className="relative flex items-start gap-4 overflow-x-auto pb-3 xl:grid xl:grid-cols-4">
      {taskStatuses.map((status) => (
        <BoardColumn key={status} status={status} tasks={tasks.filter((task) => task.status === status)} onOpen={onOpen} onMove={onMove} onDropTask={dropTask(status)} />
      ))}
    </div>
  );
};
