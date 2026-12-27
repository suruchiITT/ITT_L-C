import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../../config/env';
import { logger } from '../../config/logger';
import { verifyAccessToken } from '../../modules/auth/accessToken';
import { loadPrincipal } from '../../modules/auth/principalLoader';
import { eventRepository } from '../../modules/event/event.repository';
import { resolveEventPermission } from '../middlewares/eventAccess';
import type { AuthPrincipal } from '../types/authPrincipal';

let socketServer: Server | null = null;

const userRoom = (userId: string): string => `user:${userId}`;
const eventRoom = (eventId: string): string => `event:${eventId}`;

const authenticateSocket = async (socket: Socket, next: (error?: Error) => void): Promise<void> => {
  try {
    const payload = verifyAccessToken(String(socket.handshake.auth.token));
    const principal = await loadPrincipal(payload);
    if (!principal) throw new Error('Unknown user');
    socket.data.principal = principal;
    next();
  } catch {
    next(new Error('UNAUTHORIZED'));
  }
};

const joinEventRoom = async (socket: Socket, eventId: unknown): Promise<void> => {
  if (typeof eventId !== 'string' || !/^[a-f\d]{24}$/i.test(eventId)) return;
  const event = await eventRepository.findById(eventId);
  const principal = socket.data.principal as AuthPrincipal;
  if (event && resolveEventPermission(event, principal)) await socket.join(eventRoom(eventId));
};

const handleConnection = (socket: Socket): void => {
  const principal = socket.data.principal as AuthPrincipal;
  void socket.join(userRoom(principal.id));
  socket.on('event:join', (eventId: unknown) => {
    joinEventRoom(socket, eventId).catch((error) => logger.error({ error }, 'Could not join event room'));
  });
  socket.on('event:leave', (eventId: unknown) => void socket.leave(eventRoom(String(eventId))));
};

export const startRealtimeServer = (httpServer: HttpServer): void => {
  socketServer = new Server(httpServer, { cors: { origin: env.CLIENT_URL } });
  socketServer.use((socket, next) => void authenticateSocket(socket, next));
  socketServer.on('connection', handleConnection);
};

export const stopRealtimeServer = async (): Promise<void> => {
  await socketServer?.close();
  socketServer = null;
};

/** Sends live updates. Before the socket server starts (for example in tests) it does nothing. */
export const realtimeGateway = {
  sendToUsers: (userIds: unknown[], eventName: string, payload: unknown): void => {
    if (userIds.length > 0) socketServer?.to(userIds.map((id) => userRoom(String(id)))).emit(eventName, payload);
  },
  /** Tells everyone viewing an event which part of it changed, so their screen can refresh it. */
  announceEventChange: (eventId: unknown, resource: string): void => {
    socketServer?.to(eventRoom(String(eventId))).emit('event:changed', { eventId: String(eventId), resource });
  },
};
