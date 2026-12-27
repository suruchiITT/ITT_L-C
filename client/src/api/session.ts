import type { SessionUser } from './types';

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: SessionUser;
}

const storageKey = 'eventcraft.refreshToken';

export const refreshTokenStorage = {
  read: () => localStorage.getItem(storageKey),
  save: (refreshToken: string) => localStorage.setItem(storageKey, refreshToken),
  clear: () => localStorage.removeItem(storageKey),
};

/** Lets only one browser tab refresh at a time, because every refresh token works exactly once. */
const withTabLock = <TResult>(work: () => Promise<TResult>): Promise<TResult> =>
  navigator.locks ? navigator.locks.request('eventcraft-refresh', work) as Promise<TResult> : work();

const requestNewSession = async (): Promise<Session | null> => {
  const refreshToken = refreshTokenStorage.read();
  if (!refreshToken) return null;
  const response = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (response.status === 400 || response.status === 401) refreshTokenStorage.clear();
  if (!response.ok) return null;
  const session = (await response.json()) as Session;
  refreshTokenStorage.save(session.refreshToken);
  return session;
};

let runningRefresh: Promise<Session | null> | null = null;

/** Many requests can fail together when the access token expires; they all share one refresh. */
export const refreshSession = (): Promise<Session | null> => {
  runningRefresh ??= withTabLock(requestNewSession)
    .catch(() => null)
    .finally(() => {
      runningRefresh = null;
    });
  return runningRefresh;
};
