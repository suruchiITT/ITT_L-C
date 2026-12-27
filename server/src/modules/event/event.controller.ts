import type { Request, Response } from 'express';
import type { EventStatus } from '../../constants';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { auditService } from '../audit/audit.service';
import { collaboratorService } from './collaborator.service';
import { eventService } from './event.service';
import { eventTemplateService } from './eventTemplate.service';
import { subEventService } from './subEvent.service';

export const createEvent = async (request: Request, response: Response) => {
  response.status(201).json(await eventService.createEvent(getActor(request), request.body));
};

export const listEvents = async (request: Request, response: Response) => {
  const { status } = getQuery<{ status?: EventStatus }>(request);
  response.json(await eventService.listEvents(getActor(request), status));
};

export const getEventDetails = (request: Request, response: Response) => {
  response.json(eventService.withPermission(getEvent(request), getActor(request)));
};

export const updateEvent = async (request: Request, response: Response) => {
  response.json(await eventService.updateEvent(getEvent(request), getActor(request), request.body));
};

export const deleteEvent = async (request: Request, response: Response) => {
  await eventService.deleteEvent(getEvent(request), getActor(request));
  response.json({ message: 'The event has been deleted.' });
};

export const getSharedEvent = async (request: Request, response: Response) => {
  response.json(await eventService.getSharedEvent(getParam(request, 'shareCode')));
};

export const getEventActivity = async (request: Request, response: Response) => {
  response.json(await auditService.listEventActivity([getEvent(request)._id], 50));
};

export const listMembers = async (request: Request, response: Response) => {
  response.json(await collaboratorService.listMembers(getEvent(request)));
};

export const saveCollaborator = async (request: Request, response: Response) => {
  response.json(await collaboratorService.saveCollaborator(getEvent(request), getActor(request), request.body));
};

export const removeCollaborator = async (request: Request, response: Response) => {
  const userId = getParam(request, 'userId');
  response.json(await collaboratorService.removeCollaborator(getEvent(request), getActor(request), userId));
};

export const listSubEvents = async (request: Request, response: Response) => {
  response.json(await subEventService.listSubEvents(getEvent(request)));
};

export const addSubEvent = async (request: Request, response: Response) => {
  response.status(201).json(await subEventService.addSubEvent(getEvent(request), getActor(request), request.body));
};

export const updateSubEvent = async (request: Request, response: Response) => {
  const subEventId = getParam(request, 'subEventId');
  response.json(await subEventService.updateSubEvent(getEvent(request), getActor(request), subEventId, request.body));
};

export const deleteSubEvent = async (request: Request, response: Response) => {
  await subEventService.deleteSubEvent(getEvent(request), getActor(request), getParam(request, 'subEventId'));
  response.json({ message: 'The ceremony has been removed.' });
};

export const addScheduleItem = async (request: Request, response: Response) => {
  const subEventId = getParam(request, 'subEventId');
  response.status(201).json(await subEventService.addScheduleItem(getEvent(request), subEventId, request.body));
};

export const updateScheduleItem = async (request: Request, response: Response) => {
  const [subEventId, itemId] = [getParam(request, 'subEventId'), getParam(request, 'itemId')];
  response.json(await subEventService.updateScheduleItem(getEvent(request), subEventId, itemId, request.body));
};

export const deleteScheduleItem = async (request: Request, response: Response) => {
  const [subEventId, itemId] = [getParam(request, 'subEventId'), getParam(request, 'itemId')];
  response.json(await subEventService.deleteScheduleItem(getEvent(request), subEventId, itemId));
};

export const listTemplates = async (_request: Request, response: Response) => {
  response.json(await eventTemplateService.listTemplates());
};
