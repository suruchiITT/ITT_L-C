import type { TaskStatus } from '@/api/types';
import { DueDate } from '@/components/TaskRow';
import { StatusBadge } from '@/components/ui/Badge';
import { SelectField } from '@/components/ui/Fields';
import { TableFrame } from '@/components/ui/Panel';
import { taskStatuses, toOptions } from '@/lib/options';
import type { TaskViewProps } from './TaskBoard';

export const TaskTable = ({ tasks, onOpen, onMove }: TaskViewProps) => (
  <TableFrame label="Tasks">
    <thead>
      <tr><th scope="col">Task</th><th scope="col">Due</th><th scope="col">Assigned to</th><th scope="col">Priority</th><th scope="col">Status</th></tr>
    </thead>
    <tbody>
      {tasks.map((task) => (
        <tr key={task.id}>
          <td><button type="button" className="text-left font-semibold hover:text-rani-700 hover:underline" onClick={() => onOpen(task)}>{task.title}</button></td>
          <td className="whitespace-nowrap"><DueDate task={task} /></td>
          <td>{task.assignee?.name ?? <span className="text-muted">Nobody</span>}</td>
          <td><StatusBadge status={task.priority} /></td>
          <td>
            {onMove ? (
              <SelectField label={`Status of ${task.title}`} isLabelHidden className="w-36" options={toOptions(taskStatuses)} value={task.status} onChange={({ target }) => onMove(task, target.value as TaskStatus)} />
            ) : (
              <StatusBadge status={task.status} />
            )}
          </td>
        </tr>
      ))}
    </tbody>
  </TableFrame>
);
