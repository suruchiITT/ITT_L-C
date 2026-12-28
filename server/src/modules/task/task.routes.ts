import type { Request, Response } from 'express';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { taskService } from './task.service';
import { createTaskSchema, listTasksSchema, type TaskView, taskStatusSchema, updateTaskSchema } from './task.validation';

const createTask = async (request: Request, response: Response) => {
  response.status(201).json(await taskService.createTask(getEvent(request), getActor(request), request.body));
};

const listTasks = async (request: Request, response: Response) => {
  const { view } = getQuery<{ view: TaskView }>(request);
  response.json(await taskService.listTasks(getEvent(request), view));
};

const updateTask = async (request: Request, response: Response) => {
  const taskId = getParam(request, 'taskId');
  response.json(await taskService.updateTask(getEvent(request), getActor(request), taskId, request.body));
};

const deleteTask = async (request: Request, response: Response) => {
  await taskService.deleteTask(getEvent(request), getActor(request), getParam(request, 'taskId'));
  response.json({ message: 'The task has been deleted.' });
};

const listAssignedTasks = async (request: Request, response: Response) => {
  response.json(await taskService.listAssignedTasks(getActor(request)));
};

const updateAssignedTask = async (request: Request, response: Response) => {
  const taskId = getParam(request, 'taskId');
  response.json(await taskService.updateAssignedTaskStatus(getActor(request), taskId, request.body.status));
};

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;

export const taskRouter = createModuleRouter('Tasks', [
  { method: 'get', path: '/tasks/assigned', summary: 'List tasks assigned to me', access: ['PLANNER', 'VENDOR'], handler: listAssignedTasks },
  { method: 'put', path: '/tasks/:taskId/status', summary: 'Update the status of my task', access: ['PLANNER', 'VENDOR'], body: taskStatusSchema, handler: updateAssignedTask },
  { method: 'post', path: '/events/:eventId/tasks', summary: 'Create a task', access: planners, eventPermission: 'EDIT', body: createTaskSchema, handler: createTask },
  { method: 'get', path: '/events/:eventId/tasks', summary: 'List tasks as list, kanban or timeline', access: planners, eventPermission: 'VIEW', query: listTasksSchema, handler: listTasks },
  { method: 'put', path: '/events/:eventId/tasks/:taskId', summary: 'Update a task', access: planners, eventPermission: 'EDIT', body: updateTaskSchema, handler: updateTask },
  { method: 'delete', path: '/events/:eventId/tasks/:taskId', summary: 'Delete a task', access: planners, eventPermission: 'EDIT', handler: deleteTask },
]);
