import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { baseApi, type TagType } from '@/api/baseApi';
import { refreshSession } from '@/api/session';
import { sessionEnded, sessionStarted } from '@/app/authSlice';
import { store, useAppDispatch } from '@/app/store';

let socket: Socket | null = null;
const openEventIds = new Set<string>();

/** Which cached data is out of date after the server says a part of the event changed. */
const tagsByResource: Record<string, TagType[]> = {
  ACTIVITY: ['Activity', 'Report'],
  EVENT: ['Event', 'Member'],
  SUB_EVENTS: ['SubEvent'],
  DAY_OF: ['SubEvent'],
  BOOKINGS: ['Booking', 'Budget'],
  BUDGET: ['Budget', 'Event'],
  GUESTS: ['Guest', 'Seating'],
  SEATING: ['Seating', 'Guest'],
  TASKS: ['Task'],
};

const tagsByMessage: Record<string, TagType[]> = {
  'notification:new': ['Notification', 'Report'],
  'message:new': ['Message', 'Conversation'],
  'conversation:changed': ['Conversation'],
  'booking:changed': ['Booking', 'Report'],
  'task:changed': ['Task', 'Report'],
};

const reconnectWithNewToken = async (error: Error): Promise<void> => {
  if (error.message !== 'UNAUTHORIZED') return;
  const session = await refreshSession();
  store.dispatch(session ? sessionStarted(session) : sessionEnded());
  if (session) socket?.connect();
};

const connectSocket = (refresh: (tags: TagType[]) => void): Socket => {
  const newSocket = io({ auth: (send) => send({ token: store.getState().auth.accessToken }) });
  newSocket.on('connect', () => openEventIds.forEach((eventId) => newSocket.emit('event:join', eventId)));
  newSocket.on('connect_error', (error) => void reconnectWithNewToken(error));
  newSocket.on('event:changed', ({ resource }: { resource: string }) => refresh(tagsByResource[resource] ?? ['Report']));
  Object.entries(tagsByMessage).forEach(([name, tags]) => newSocket.on(name, () => refresh(tags)));
  return newSocket;
};

/** Keeps every open screen up to date while the user is logged in. */
export const useRealtimeUpdates = (): void => {
  const dispatch = useAppDispatch();
  useEffect(() => {
    socket = connectSocket((tags) => dispatch(baseApi.util.invalidateTags(tags)));
    return () => {
      socket?.disconnect();
      socket = null;
    };
  }, [dispatch]);
};

/** Follows the changes of one event while its pages are open. */
export const useEventRoom = (eventId: string): void => {
  useEffect(() => {
    openEventIds.add(eventId);
    if (socket?.connected) socket.emit('event:join', eventId);
    return () => {
      openEventIds.delete(eventId);
      socket?.emit('event:leave', eventId);
    };
  }, [eventId]);
};
