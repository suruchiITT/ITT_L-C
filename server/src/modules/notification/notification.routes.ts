import type { Request, Response } from 'express';
import { getActor, getParam } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { notificationService } from './notification.service';

const listNotifications = async (request: Request, response: Response) => {
  response.json(await notificationService.listForUser(getActor(request).id));
};

const markOneAsRead = async (request: Request, response: Response) => {
  await notificationService.markAsRead(getActor(request).id, getParam(request, 'notificationId'));
  response.json({ message: 'Notification marked as read.' });
};

const markAllAsRead = async (request: Request, response: Response) => {
  await notificationService.markAsRead(getActor(request).id);
  response.json({ message: 'All notifications marked as read.' });
};

export const notificationRouter = createModuleRouter('Notifications', [
  { method: 'get', path: '/notifications', summary: 'List my notifications', access: 'AUTHENTICATED', handler: listNotifications },
  { method: 'put', path: '/notifications/read-all', summary: 'Mark all as read', access: 'AUTHENTICATED', handler: markAllAsRead },
  { method: 'put', path: '/notifications/:notificationId/read', summary: 'Mark one as read', access: 'AUTHENTICATED', handler: markOneAsRead },
]);
