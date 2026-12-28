import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useListTasksQuery, useSaveTaskMutation } from '@/api/planningApi';
import type { Task, TaskStatus } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { useEventContext } from './EventLayout';
import { TaskBoard } from './TaskBoard';
import { TaskForm } from './TaskForm';
import { TaskTable } from './TaskTable';
import { TaskTimeline } from './TaskTimeline';

const views = [
  { value: 'BOARD', label: 'Board' },
  { value: 'LIST', label: 'List' },
  { value: 'TIMELINE', label: 'Timeline' },
] as const;

type View = (typeof views)[number]['value'];

const ViewSwitch = ({ view, onChange }: { view: View; onChange: (view: View) => void }) => (
  <div role="group" aria-label="How to show tasks" className="inline-flex rounded-lg border border-line bg-panel p-1">
    {views.map(({ value, label }) => (
      <button key={value} type="button" aria-pressed={view === value} onClick={() => onChange(value)} className={cn('rounded-md px-3 py-1 font-semibold', view === value ? 'bg-aubergine-900 text-white' : 'text-muted hover:text-ink')}>
        {label}
      </button>
    ))}
  </div>
);

const TasksPage = () => {
  const { event, canEdit } = useEventContext();
  const [view, setView] = useState<View>('BOARD');
  const [formTask, setFormTask] = useState<Task | 'NEW' | null>(null);
  const [saveTask] = useSaveTaskMutation();
  const { run } = useAction();
  const closeForm = () => setFormTask(null);
  const moveTask = (task: Task, status: TaskStatus) => void run(() => saveTask({ eventId: event.id, taskId: task.id, details: { status } }).unwrap());
  const addButton = canEdit && <Button icon={<Plus className="size-5" />} onClick={() => setFormTask('NEW')}>Add task</Button>;
  const viewProps = { onOpen: setFormTask, onMove: canEdit ? moveTask : undefined };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ViewSwitch view={view} onChange={setView} />
        {addButton}
      </div>
      <QueryView query={useListTasksQuery(event.id)}>
        {(tasks) => (
          <>
            {tasks.length === 0 && <EmptyState title="No tasks yet" action={addButton} />}
            {tasks.length > 0 && view === 'BOARD' && <TaskBoard tasks={tasks} {...viewProps} />}
            {tasks.length > 0 && view === 'LIST' && <TaskTable tasks={tasks} {...viewProps} />}
            {tasks.length > 0 && view === 'TIMELINE' && <TaskTimeline eventId={event.id} onOpen={setFormTask} />}
            <Dialog title={formTask === 'NEW' ? 'Add task' : 'Task'} isWide isOpen={formTask !== null} onClose={closeForm}>
              <TaskForm event={event} tasks={tasks} task={formTask === 'NEW' ? undefined : (formTask ?? undefined)} canEdit={canEdit} onClose={closeForm} />
            </Dialog>
          </>
        )}
      </QueryView>
    </>
  );
};

export default TasksPage;
