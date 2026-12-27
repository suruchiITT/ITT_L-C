import type { TaskStatus } from '../../constants';
import { badRequest, ruleViolation } from '../../shared/errors/appError';
import type { TaskDocument, TaskRecord } from './task.model';
import { taskRepository } from './task.repository';

type DependencyMap = Map<string, string[]>;

/** Follows the dependencies from one task and reports whether they lead back to it. */
export const createsCircularDependency = (taskId: string, dependencyMap: DependencyMap): boolean => {
  const visited = new Set<string>();
  const waiting = [...(dependencyMap.get(taskId) ?? [])];
  while (waiting.length > 0) {
    const currentId = waiting.pop() as string;
    if (currentId === taskId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    waiting.push(...(dependencyMap.get(currentId) ?? []));
  }
  return false;
};

const buildDependencyMap = (tasks: TaskDocument[]): DependencyMap =>
  new Map(tasks.map((task) => [String(task._id), task.dependencies.map(String)]));

/** Dependencies must be tasks of the same event and must not form a loop. */
export const assertValidDependencies = async (task: Pick<TaskRecord, '_id' | 'eventId'>, dependencyIds: string[]): Promise<void> => {
  if (dependencyIds.length === 0) return;
  const dependencyMap = buildDependencyMap(await taskRepository.findMany({ eventId: task.eventId }));
  if (!dependencyIds.every((dependencyId) => dependencyMap.has(dependencyId))) {
    throw badRequest('A task can only depend on other tasks of the same event.');
  }
  const taskId = String(task._id);
  dependencyMap.set(taskId, dependencyIds);
  if (createsCircularDependency(taskId, dependencyMap)) {
    throw ruleViolation('These tasks would wait for each other forever. Remove one of the dependencies.');
  }
};

/** A task can start only after every task it depends on is done. */
export const assertCanStart = async (dependencyIds: unknown[], status: TaskStatus): Promise<void> => {
  if (!['IN_PROGRESS', 'DONE'].includes(status) || dependencyIds.length === 0) return;
  const unfinishedTasks = await taskRepository.findMany({ _id: { $in: dependencyIds }, status: { $ne: 'DONE' } } as never);
  if (unfinishedTasks.length > 0) {
    throw ruleViolation(`Finish these first: ${unfinishedTasks.map(({ title }) => title).join(', ')}.`);
  }
};
