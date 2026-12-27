import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { GuestPortal } from '@/api/types';
import { fakeServer, renderApp } from '@/test/renderApp';

const createPortal = (answer: Partial<GuestPortal['guest']> = {}): GuestPortal => ({
  guest: { id: 'guest-1', name: 'Meera Shah', side: 'BRIDE', priority: 'MEDIUM', plusOnes: 2, rsvpStatus: 'PENDING', attendingPlusOnes: 0, tableId: null, ...answer },
  event: { id: 'event-1', title: 'Asha Weds Dev', venue: 'Jaipur', startDate: '2099-02-10T00:00:00.000Z', endDate: '2099-02-11T00:00:00.000Z' },
  invitation: { subject: 'Invitation', heading: 'You are invited', message: 'Dear Meera, please join us.', accentColor: '#a8124f' },
  schedule: [], updates: [], tableName: null,
});

describe('invitation page', () => {
  it('saves the answer of a guest without a login', async () => {
    let portal = createPortal();
    const requests = fakeServer({
      'POST /auth/guest-login': { accessToken: 'guest-token' }, 'GET /guest-portal': () => portal,
      'PUT /events/event-1/guests/guest-1/rsvp': () => (portal = createPortal({ rsvpStatus: 'ATTENDING', attendingPlusOnes: 1 })),
    });
    const user = renderApp('/invitation/secret-token');
    await user.click(await screen.findByLabelText('Yes, I will be there'));
    await user.selectOptions(screen.getByLabelText('Meal'), 'JAIN');
    await user.clear(screen.getByLabelText('People you bring (up to 2)'));
    await user.type(screen.getByLabelText('People you bring (up to 2)'), '1');
    await user.click(screen.getByRole('button', { name: 'Send my answer' }));
    expect(await screen.findByText(/We are happy that you will be there/)).toBeInTheDocument();
    expect(requests.find(({ method }) => method === 'PUT')?.body).toMatchObject({ status: 'ATTENDING', mealPreference: 'JAIN', plusOnes: 1 });
  });
});
