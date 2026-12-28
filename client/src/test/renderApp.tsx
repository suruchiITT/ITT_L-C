import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import type { UserRole } from '@/api/types';
import { App } from '@/App';
import { createStore } from '@/app/store';
import { Toaster } from '@/components/ui/Feedback';

export interface SentRequest {
  method: string;
  path: string;
  body: unknown;
}

type Reply = unknown | ((request: SentRequest) => unknown);

/** Lets a fake reply answer with an error status. */
export class ErrorReply {
  constructor(readonly status: number, readonly code: string, readonly message: string) {}
}

const toResponse = (reply: unknown): Response => {
  if (!(reply instanceof ErrorReply)) return Response.json(reply ?? null);
  const { status, code, message } = reply;
  return Response.json({ error: { code, message } }, { status });
};

const readRequest = async (input: RequestInfo | URL, init?: RequestInit): Promise<SentRequest> => {
  const request = input instanceof Request ? input : new Request(input, init);
  const text = await request.clone().text();
  // Uploads are sent as form data, so only JSON is read.
  const isJson = request.headers.get('content-type')?.includes('json');
  return { method: request.method, path: new URL(request.url).pathname.replace('/api', ''), body: isJson && text ? JSON.parse(text) : undefined };
};

/** Replaces the server: replies are looked up by "METHOD /path". Returns the list of requests sent. */
export const fakeServer = (replies: Record<string, Reply>): SentRequest[] => {
  const requests: SentRequest[] = [];
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = await readRequest(input, init);
    requests.push(request);
    const key = `${request.method} ${request.path}`;
    if (!(key in replies)) return toResponse(new ErrorReply(404, 'NOT_FOUND', `No fake reply for ${key}`));
    const reply = replies[key];
    return toResponse(typeof reply === 'function' ? reply(request) : reply);
  });
  return requests;
};

export const createSession = (role: UserRole) => ({
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
  user: { id: 'user-1', name: 'Asha Rao', email: 'asha@example.com', role },
});

/** Everything the page frame asks for once someone is logged in. */
export const loggedInAs = (role: UserRole): Record<string, Reply> => {
  localStorage.setItem('eventcraft.refreshToken', 'test-refresh-token');
  return {
    'POST /auth/refresh': createSession(role),
    'GET /notifications': { items: [], unreadCount: 0 },
    'GET /conversations': [],
  };
};

export const renderApp = (path: string) => {
  const user = userEvent.setup();
  render(
    <Provider store={createStore()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <Toaster />
      </MemoryRouter>
    </Provider>,
  );
  return user;
};
