import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Conversation, Message } from '@/api/types';
import { fakeServer, loggedInAs, renderApp } from '@/test/renderApp';

const conversation: Conversation = {
  id: 'chat-1', eventId: 'event-1', type: 'DIRECT', lastMessageText: 'Hello', lastMessageAt: '2026-01-05T10:00:00.000Z', unreadCount: 0,
  participants: [{ id: 'user-1', name: 'Asha Rao', role: 'PLANNER' }, { id: 'user-9', name: 'Rasoi Royal', role: 'VENDOR' }], event: { title: 'Asha Weds Dev' },
};

const createMessage = (id: string, content: string): Message => ({
  id, conversationId: 'chat-1', senderId: 'user-9', content, attachments: [], createdAt: '2026-01-05T10:00:00.000Z', sender: { name: 'Rasoi Royal' },
});

describe('chat', () => {
  it('shows the messages, sends a new one and can be closed again', async () => {
    const requests = fakeServer({
      ...loggedInAs('PLANNER'), 'GET /conversations': [conversation], 'GET /conversations/chat-1/messages': [createMessage('message-1', 'Hello from the kitchen')],
      'POST /conversations/chat-1/messages': createMessage('message-2', 'Thank you'),
    });
    const user = renderApp('/messages/chat-1');
    expect(await screen.findByText('Hello from the kitchen')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Message'), 'Thank you{Enter}');
    expect(requests.find(({ method, path }) => method === 'POST' && path.endsWith('/messages'))?.body).toEqual({ content: 'Thank you', attachments: [] });
    await user.click(screen.getByRole('link', { name: 'All chats' }));
    expect(await screen.findByText('Choose a chat on the left.')).toBeInTheDocument();
  });

  it('clears the unread badge once the chat is open', async () => {
    let unreadCount = 1;
    const openChat = () => {
      unreadCount = 0;
      return [createMessage('message-1', 'Hello from the kitchen')];
    };
    fakeServer({ ...loggedInAs('PLANNER'), 'GET /conversations': () => [{ ...conversation, unreadCount }], 'GET /conversations/chat-1/messages': openChat });
    const user = renderApp('/messages');
    await user.click(await screen.findByRole('link', { name: /Rasoi Royal.*1.*unread/s }));
    expect(await screen.findByText('Hello from the kitchen')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('unread')).not.toBeInTheDocument());
  });
});
