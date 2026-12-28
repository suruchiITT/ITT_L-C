import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { useListMembersQuery } from '@/api/eventApi';
import { useDeleteTaskMutation, useSaveTaskMutation } from '@/api/planningApi';
import type { EventSummary, Task } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { useAction } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { toDateInput } from '@/lib/format';
import { taskPriorities, taskStatuses, toOptions } from '@/lib/options';
import { requiredDate, requiredText } from '@/lib/schemas';

const blankToNull = z.string().transform((text) => text || null);

const taskSchema = z
  .object({
    title: requiredText('Describe the task'),
    description: z.string().trim(),
    assigneeId: blankToNull,
    priority: z.enum(taskPriorities),
    status: z.enum(taskStatuses),
    startDate: blankToNull,
    dueDate: requiredDate('Choose a due date'),
    isMilestone: z.boolean(),
    dependencies: z.array(z.string()),
  })
  .refine(({ startDate, dueDate }) => !startDate || startDate <= dueDate, { message: 'The start must be before the due date', path: ['startDate'] });

type TaskFormValues = z.infer<typeof taskSchema>;

const toFormValues = (task?: Task) => ({
  title: task?.title ?? '', description: task?.description ?? '', assigneeId: task?.assigneeId ?? '', priority: task?.priority ?? ('MEDIUM' as const),
  status: task?.status ?? ('TODO' as const), startDate: toDateInput(task?.startDate), dueDate: toDateInput(task?.dueDate),
  isMilestone: task?.isMilestone ?? false, dependencies: task?.dependencies ?? [],
});

const DependencyList = ({ tasks, form }: { tasks: Task[]; form: UseFormReturn<TaskFormValues> }) => (
  <details className="rounded-lg border border-line p-3 sm:col-span-2">
    <summary className="font-semibold">Waits for other tasks ({form.watch('dependencies').length})</summary>
    <div className="mt-3 max-h-44 space-y-2 overflow-y-auto">
      {tasks.map(({ id, title }) => <CheckboxField key={id} label={title} value={id} {...form.register('dependencies')} />)}
    </div>
  </details>
);

interface TaskFormProps {
  event: EventSummary;
  tasks: Task[];
  task?: Task;
  canEdit: boolean;
  onClose: () => void;
}

/** Asks once more before deleting, without opening a second dialog. */
const DeleteTaskButton = ({ eventId, taskId, onClose }: { eventId: string; taskId: string; onClose: () => void }) => {
  const [deleteTask] = useDeleteTaskMutation();
  const [isAsking, setIsAsking] = useState(false);
  const { run, isBusy } = useAction();
  const handleClick = async () => {
    if (!isAsking) return setIsAsking(true);
    if (await run(() => deleteTask({ eventId, taskId }).unwrap(), 'Task deleted.')) onClose();
  };
  return <Button variant="danger" className="mr-auto" isBusy={isBusy} onClick={() => void handleClick()}>{isAsking ? 'Yes, delete it' : 'Delete'}</Button>;
};

export const TaskForm = ({ event, tasks, task, canEdit, onClose }: TaskFormProps) => {
  const { data: members = [] } = useListMembersQuery(event.id);
  const [saveTask] = useSaveTaskMutation();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<TaskFormValues>({
    schema: taskSchema,
    defaultValues: toFormValues(task),
    onSubmit: async (details) => {
      await saveTask({ eventId: event.id, taskId: task?.id, details }).unwrap();
      onClose();
    },
  });
  return (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
        {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
        <TextField label="Task" className="sm:col-span-2" {...field('title')} />
        <TextAreaField label="Details (optional)" className="sm:col-span-2" {...field('description')} />
        <SelectField label="Assigned to" options={members.map(({ userId, name }) => ({ value: userId, label: name }))} emptyLabel="Nobody yet" {...field('assigneeId')} />
        <SelectField label="Priority" options={toOptions(taskPriorities)} {...field('priority')} />
        <TextField label="Start (optional)" type="date" {...field('startDate')} />
        <TextField label="Due" type="date" {...field('dueDate')} />
        <SelectField label="Status" options={toOptions(taskStatuses)} {...field('status')} />
        <CheckboxField label="Milestone" hint="A key moment of the plan" className="self-end" {...form.register('isMilestone')} />
        {tasks.length > 0 && <DependencyList tasks={tasks.filter(({ id }) => id !== task?.id)} form={form} />}
      </fieldset>
      {canEdit && (
        <DialogActions onCancel={onClose}>
          {task && <DeleteTaskButton eventId={event.id} taskId={task.id} onClose={onClose} />}
          <Button type="submit" isBusy={isBusy}>Save task</Button>
        </DialogActions>
      )}
    </form>
  );
};
