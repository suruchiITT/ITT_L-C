import type { Request, Response } from 'express';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { communicationService } from './communication.service';
import { createConversationSchema, listMessagesSchema, sendMessageSchema } from './communication.validation';

const createConversation = async (request: Request, response: Response) => {
  response.status(201).json(await communicationService.createConversation(getEvent(request), getActor(request), request.body));
};

const openBookingConversation = async (request: Request, response: Response) => {
  response.json(await communicationService.openBookingConversation(getParam(request, 'bookingId'), getActor(request)));
};

const listEventConversations = async (request: Request, response: Response) => {
  response.json(await communicationService.listConversations(getActor(request), getEvent(request)._id));
};

const listConversations = async (request: Request, response: Response) => {
  response.json(await communicationService.listConversations(getActor(request)));
};

const listMessages = async (request: Request, response: Response) => {
  const { before } = getQuery<{ before?: Date }>(request);
  response.json(await communicationService.listMessages(getParam(request, 'conversationId'), getActor(request), before));
};

const sendMessage = async (request: Request, response: Response) => {
  const conversationId = getParam(request, 'conversationId');
  response.status(201).json(await communicationService.sendMessage(conversationId, getActor(request), request.body));
};

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;
const members = ['PLANNER', 'VENDOR', 'SUPER_ADMIN'] as const;

export const communicationRouter = createModuleRouter('Communication', [
  { method: 'post', path: '/events/:eventId/conversations', summary: 'Start a direct or group chat', access: planners, eventPermission: 'VIEW', body: createConversationSchema, handler: createConversation },
  { method: 'get', path: '/events/:eventId/conversations', summary: 'List my chats for one event', access: planners, eventPermission: 'VIEW', handler: listEventConversations },
  { method: 'post', path: '/bookings/:bookingId/conversation', summary: 'Open the chat about a booking', access: members, handler: openBookingConversation },
  { method: 'get', path: '/conversations', summary: 'List all my chats', access: members, handler: listConversations },
  { method: 'get', path: '/conversations/:conversationId/messages', summary: 'Read messages', access: members, query: listMessagesSchema, handler: listMessages },
  { method: 'post', path: '/conversations/:conversationId/messages', summary: 'Send a message', access: members, body: sendMessageSchema, handler: sendMessage },
]);
