import { baseApi } from './baseApi';
import type { AppNotification, Attachment, Conversation, Message } from './types';

interface NewConversation {
  eventId: string;
  type: 'DIRECT' | 'GROUP';
  title?: string;
  participantIds: string[];
}

/** Chat and notifications. */
export const messageApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listConversations: build.query<Conversation[], void>({ query: () => '/conversations', providesTags: ['Conversation'] }),
    createConversation: build.mutation<Conversation, NewConversation>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/conversations`, method: 'POST', body }), invalidatesTags: ['Conversation'],
    }),
    listMessages: build.query<Message[], string>({
      query: (conversationId) => `/conversations/${conversationId}/messages`, providesTags: ['Message'],
      // The server marks a chat as read when it is opened, so the unread badges have to be loaded again.
      onQueryStarted: async (_conversationId, { dispatch, queryFulfilled }) => {
        const isLoaded = await queryFulfilled.then(() => true, () => false);
        if (isLoaded) dispatch(baseApi.util.invalidateTags(['Conversation']));
      },
    }),
    loadOlderMessages: build.mutation<Message[], { conversationId: string; before: string }>({
      query: ({ conversationId, before }) => ({ url: `/conversations/${conversationId}/messages`, params: { before } }),
    }),
    sendMessage: build.mutation<Message, { conversationId: string; content: string; attachments: Attachment[] }>({
      query: ({ conversationId, ...body }) => ({ url: `/conversations/${conversationId}/messages`, method: 'POST', body }),
      invalidatesTags: ['Message', 'Conversation'],
    }),
    listNotifications: build.query<{ items: AppNotification[]; unreadCount: number }, void>({
      query: () => '/notifications', providesTags: ['Notification'],
    }),
    markNotificationRead: build.mutation<unknown, string>({
      query: (notificationId) => ({ url: `/notifications/${notificationId}/read`, method: 'PUT' }), invalidatesTags: ['Notification'],
    }),
    markAllNotificationsRead: build.mutation<unknown, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PUT' }), invalidatesTags: ['Notification'],
    }),
  }),
});

export const {
  useListConversationsQuery, useCreateConversationMutation, useListMessagesQuery, useLoadOlderMessagesMutation, useSendMessageMutation,
  useListNotificationsQuery, useMarkNotificationReadMutation, useMarkAllNotificationsReadMutation,
} = messageApi;
