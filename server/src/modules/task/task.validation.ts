import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../constants';
import { objectIdText, optionalText, requiredText } from '../../shared/utils/validationShapes';

const taskShape = {
  title: requiredText(200),
  description: optionalText(2000),
  assigneeId: objectIdText.nullish(),
  subEventId: objectIdText.nullish(),
  priority: z.enum(TASK_PRIORITIES),
  startDate: z.coerce.date().nullish(),
  dueDate: z.coerce.date(),
  isMilestone: z.boolean(),
  dependencies: z.array(objectIdText).max(50),
  status: z.enum(TASK_STATUSES),
};

export const createTaskSchema = z.object({
  ...taskShape,
  priority: taskShape.priority.default('MEDIUM'),
  isMilestone: taskShape.isMilestone.default(false),
  dependencies: taskShape.dependencies.default([]),
  status: taskShape.status.default('TODO'),
});

export const updateTaskSchema = z.object(taskShape).partial();

export const taskStatusSchema = z.object({ status: z.enum(TASK_STATUSES) });

export const listTasksSchema = z.object({ view: z.enum(['list', 'kanban', 'timeline']).default('list') });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskView = z.infer<typeof listTasksSchema>['view'];
