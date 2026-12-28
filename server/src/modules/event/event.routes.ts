import { createModuleRouter } from '../../shared/http/routeRegistry';
import * as controller from './event.controller';
import * as schemas from './event.validation';

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;

export const eventRouter = createModuleRouter('Events', [
  { method: 'get', path: '/public/events/:shareCode', summary: 'Open a shared event page', access: 'PUBLIC', handler: controller.getSharedEvent },
  { method: 'get', path: '/event-templates', summary: 'List event templates', access: planners, handler: controller.listTemplates },
  { method: 'post', path: '/events', summary: 'Create an event with its checklist', access: ['PLANNER'], body: schemas.createEventSchema, handler: controller.createEvent },
  { method: 'get', path: '/events', summary: 'List my events', access: planners, query: schemas.listEventsSchema, handler: controller.listEvents },
  { method: 'get', path: '/events/:eventId', summary: 'Get one event', access: planners, eventPermission: 'VIEW', handler: controller.getEventDetails },
  { method: 'put', path: '/events/:eventId', summary: 'Update an event', access: planners, eventPermission: 'EDIT', body: schemas.updateEventSchema, handler: controller.updateEvent },
  { method: 'delete', path: '/events/:eventId', summary: 'Delete an event', access: planners, eventPermission: 'ADMIN', handler: controller.deleteEvent },
  { method: 'get', path: '/events/:eventId/activity', summary: 'Get the activity feed', access: planners, eventPermission: 'VIEW', handler: controller.getEventActivity },
  { method: 'get', path: '/events/:eventId/members', summary: 'List planners and booked vendors', access: planners, eventPermission: 'VIEW', handler: controller.listMembers },
  { method: 'post', path: '/events/:eventId/collaborators', summary: 'Invite a co-planner or change access', access: planners, eventPermission: 'ADMIN', body: schemas.collaboratorSchema, handler: controller.saveCollaborator },
  { method: 'delete', path: '/events/:eventId/collaborators/:userId', summary: 'Remove a co-planner', access: planners, eventPermission: 'ADMIN', handler: controller.removeCollaborator },
  { method: 'get', path: '/events/:eventId/sub-events', summary: 'List ceremonies', access: planners, eventPermission: 'VIEW', handler: controller.listSubEvents },
  { method: 'post', path: '/events/:eventId/sub-events', summary: 'Add a ceremony', access: planners, eventPermission: 'EDIT', body: schemas.subEventSchema, handler: controller.addSubEvent },
  { method: 'put', path: '/events/:eventId/sub-events/:subEventId', summary: 'Update a ceremony', access: planners, eventPermission: 'EDIT', body: schemas.subEventSchema, handler: controller.updateSubEvent },
  { method: 'delete', path: '/events/:eventId/sub-events/:subEventId', summary: 'Remove a ceremony', access: planners, eventPermission: 'EDIT', handler: controller.deleteSubEvent },
  { method: 'post', path: '/events/:eventId/sub-events/:subEventId/schedule-items', summary: 'Add a run-of-show item', access: planners, eventPermission: 'EDIT', body: schemas.scheduleItemSchema, handler: controller.addScheduleItem },
  { method: 'put', path: '/events/:eventId/sub-events/:subEventId/schedule-items/:itemId', summary: 'Update a run-of-show item', access: planners, eventPermission: 'EDIT', body: schemas.scheduleItemSchema, handler: controller.updateScheduleItem },
  { method: 'delete', path: '/events/:eventId/sub-events/:subEventId/schedule-items/:itemId', summary: 'Remove a run-of-show item', access: planners, eventPermission: 'EDIT', handler: controller.deleteScheduleItem },
]);
