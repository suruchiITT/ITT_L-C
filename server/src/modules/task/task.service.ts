import { TASK_STATUSES, type TaskStatus } from '../../constants';
import { notFound } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { laterOf, startOfDay } from '../../shared/utils/dateUtils';
import { humanizeCode } from '../../shared/utils/textUtils';
import { auditService } from '../audit/audit.service';
import { collaboratorService } from '../event/collaborator.service';
import type { EventDocument } from '../event/event.model';
import { subEventService } from '../event/subEvent.service';
import { notificationService } from '../notification/notification.service';
import type { TaskDocument } from './task.model';
import { taskRepository } from './task.repository';
import { assertCanStart, assertValidDependencies } from './task.rules';
import type { CreateTaskInput, TaskView, UpdateTaskInput } from './task.validation';

const assigneeRelation = { path: 'assignee', select: 'name avatarUrl role' };

const findTask = async (event: EventDocument, taskId: string): Promise<TaskDocument> => {
  const task = await taskRepository.findOne({ _id: taskId, eventId: event._id } as never);
  if (!task) throw notFound('Task');
  return task;
};

const recordTaskChange = async (task: TaskDocument, actor: AuthPrincipal, action: string, details: string): Promise<void> => {
  await auditService.record(actor, {
    action, resource: 'TASK', resourceId: task._id, eventId: task.eventId, details: `${actor.name} ${details}`,
  });
  realtimeGateway.announceEventChange(task.eventId, 'TASKS');
  if (task.assigneeId) realtimeGateway.sendToUsers([task.assigneeId], 'task:changed', { taskId: task.id });
};

const notifyAssignee = async (task: TaskDocument, event: EventDocument, actor: AuthPrincipal): Promise<void> => {
  if (!task.assigneeId || String(task.assigneeId) === actor.id) return;
  await notificationService.notify({
    userIds: [task.assigneeId], type: 'TASK_ASSIGNED', title: `New task: ${task.title}`,
    message: `${actor.name} gave you a task for ${event.title}.`, link: '/my-tasks',
  });
};

const assertValidLinks = async (event: EventDocument, { assigneeId, subEventId }: UpdateTaskInput): Promise<void> => {
  if (assigneeId) await collaboratorService.assertMembers(event, [assigneeId]);
  if (subEventId) await subEventService.findSubEvent(event, subEventId);
};

/** Saved with the status, so reports can show when work was finished. */
const completionDate = (status: TaskStatus, currentDate: Date | null = null): Date | null =>
  status === 'DONE' ? (currentDate ?? new Date()) : null;

const createTask = async (event: EventDocument, actor: AuthPrincipal, input: CreateTaskInput) => {
  await assertValidLinks(event, input);
  await assertValidDependencies({ _id: null as never, eventId: event._id }, input.dependencies);
  await assertCanStart(input.dependencies, input.status);
  const task = await taskRepository.create({
    ...input, eventId: event._id, completedAt: completionDate(input.status),
  } as never);
  await recordTaskChange(task, actor, 'TASK_CREATED', `added the task ${task.title}`);
  await notifyAssignee(task, event, actor);
  return task.populate(assigneeRelation);
};

const updateTask = async (event: EventDocument, actor: AuthPrincipal, taskId: string, changes: UpdateTaskInput) => {
  const task = await findTask(event, taskId);
  const previousAssignee = String(task.assigneeId);
  await assertValidLinks(event, changes);
  if (changes.dependencies) await assertValidDependencies(task, changes.dependencies);
  if (changes.status && changes.status !== task.status) {
    await assertCanStart(changes.dependencies ?? task.dependencies, changes.status);
  }
  task.set(changes);
  task.completedAt = completionDate(task.status, task.completedAt);
  await task.save();

  await recordTaskChange(task, actor, 'TASK_UPDATED', `updated the task ${task.title} (${humanizeCode(task.status).toLowerCase()})`);
  if (String(task.assigneeId) !== previousAssignee) await notifyAssignee(task, event, actor);
  return task.populate(assigneeRelation);
};

const deleteTask = async (event: EventDocument, actor: AuthPrincipal, taskId: string): Promise<void> => {
  const task = await findTask(event, taskId);
  await taskRepository.updateMany({ eventId: event._id }, { $pull: { dependencies: task._id } });
  await taskRepository.deleteById(task._id);
  await recordTaskChange(task, actor, 'TASK_DELETED', `deleted the task ${task.title}`);
};

const groupByStatus = (tasks: TaskDocument[]): Record<TaskStatus, TaskDocument[]> =>
  Object.fromEntries(TASK_STATUSES.map((status) => [status, tasks.filter((task) => task.status === status)])) as never;

/** Every timeline bar needs a start; tasks without one start when they were created. */
const toTimeline = (tasks: TaskDocument[]) =>
  tasks.map((task) => {
    const plannedStart = task.startDate ?? startOfDay(task.createdAt);
    return { ...task.toJSON(), startDate: plannedStart, dueDate: laterOf(task.dueDate, plannedStart) };
  });

const listTasks = async (event: EventDocument, view: TaskView) => {
  const tasks = await taskRepository.findMany({ eventId: event._id }, { sort: { dueDate: 1 }, populate: assigneeRelation });
  if (view === 'kanban') return groupByStatus(tasks);
  return view === 'timeline' ? toTimeline(tasks) : tasks;
};

/** Tasks from all events, for co-planners and vendors. */
const listAssignedTasks = (actor: AuthPrincipal) =>
  taskRepository.findMany(
    { assigneeId: actor.id } as never,
    { sort: { dueDate: 1 }, populate: { path: 'event', select: 'title startDate' } },
  );

/** A vendor cannot open the event, but may still report progress on their own task. */
const updateAssignedTaskStatus = async (actor: AuthPrincipal, taskId: string, status: TaskStatus) => {
  const task = await taskRepository.findOne({ _id: taskId, assigneeId: actor.id } as never);
  if (!task) throw notFound('Task');
  await assertCanStart(task.dependencies, status);
  await task.set({ status, completedAt: completionDate(status, task.completedAt) }).save();
  await recordTaskChange(task, actor, 'TASK_UPDATED', `moved ${task.title} to ${humanizeCode(status).toLowerCase()}`);
  return task;
};

export const taskService = { createTask, updateTask, deleteTask, listTasks, listAssignedTasks, updateAssignedTaskStatus };
