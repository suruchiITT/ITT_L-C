import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// The first test of a file also loads its page, which can take over a second on a busy computer.
configure({ asyncUtilTimeout: 8000 });

// Node needs full addresses, while the app uses short ones such as /api/events.
const NodeRequest = globalThis.Request;
globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    super(typeof input === 'string' ? new URL(input, 'http://localhost') : input, init);
  }
};

// jsdom has no layout, so it cannot scroll. New browsers return a promise here, so the stand-in does too.
Element.prototype.scrollIntoView = () => Promise.resolve() as never;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
