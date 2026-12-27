import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSession, fakeServer, loggedInAs, renderApp } from '@/test/renderApp';

describe('profile page', () => {
  it('uploads a picture and shows it at once, also in the menu', async () => {
    const profile = { ...createSession('PLANNER').user, emailNotifications: true };
    const avatarUrl = '/uploads/asha.png';
    const requests = fakeServer({
      ...loggedInAs('PLANNER'), 'GET /auth/profile': profile, 'POST /uploads': { url: avatarUrl, name: 'asha.png' }, 'PUT /auth/profile': { ...profile, avatarUrl },
    });
    const user = renderApp('/profile');
    expect((await screen.findAllByText('AR')).length).toBeGreaterThan(0);
    await user.upload(await screen.findByLabelText('Upload a picture'), new File(['photo'], 'asha.png', { type: 'image/png' }));
    await waitFor(() => expect(requests.find(({ method }) => method === 'PUT')?.body).toEqual({ avatarUrl }));
    await waitFor(() => expect(document.querySelectorAll(`img[src="${avatarUrl}"]`).length).toBeGreaterThan(0));
  });
});
