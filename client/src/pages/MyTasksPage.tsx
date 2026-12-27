import { useListMyTasksQuery, useUpdateMyTaskMutation } from '@/api/planningApi';
import type { Task, TaskStatus } from '@/api/types';
import { DueDate } from '@/components/TaskRow';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField } from '@/components/ui/Fields';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { taskStatuses, toOptions } from '@/lib/options';

const MyTask = ({ task }: { task: Task }) => {
  const [updateMyTask] = useUpdateMyTaskMutation();
  const { run, isBusy } = useAction();
  const changeStatus = (status: TaskStatus) => run(() => updateMyTask({ taskId: task.id, status }).unwrap());
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="font-semibold">{task.title}</p>
        {task.description && <p>{task.description}</p>}
        <p className="text-sm text-muted">{task.event?.title} · <DueDate task={task} /></p>
      </div>
      <div className="flex items-center gap-3">
        <StatusBadge status={task.priority} />
        <SelectField label={`Status of ${task.title}`} isLabelHidden className="w-36" disabled={isBusy} options={toOptions(taskStatuses)} value={task.status} onChange={({ target }) => void changeStatus(target.value as TaskStatus)} />
      </div>
    </li>
  );
};

const MyTasksPage = () => (
  <>
    <PageHeader title="My tasks" description="Everything assigned to you, from all events." />
    <QueryView query={useListMyTasksQuery()}>
      {(tasks) => {
        const openTasks = tasks.filter(({ status }) => status !== 'DONE');
        const finishedTasks = tasks.filter(({ status }) => status === 'DONE');
        if (tasks.length === 0) return <EmptyState title="No tasks for you">When someone assigns you a task, it appears here.</EmptyState>;
        return (
          <div className="space-y-5">
            <Panel title={`Open (${openTasks.length})`}><ul className="divide-y divide-line">{openTasks.map((task) => <MyTask key={task.id} task={task} />)}</ul></Panel>
            {finishedTasks.length > 0 && <Panel title={`Done (${finishedTasks.length})`}><ul className="divide-y divide-line">{finishedTasks.map((task) => <MyTask key={task.id} task={task} />)}</ul></Panel>}
          </div>
        );
      }}
    </QueryView>
  </>
);

export default MyTasksPage;
