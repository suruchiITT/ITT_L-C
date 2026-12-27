import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createSession, ErrorReply, fakeServer, loggedInAs, renderApp } from '@/test/renderApp';

const emptyDashboard = {
  events: [], tasks: { pendingCount: 0, overdueCount: 0, overdue: [], upcoming: [] },
  bookings: { activeCount: 0, awaitingAnswer: [] }, pendingPayments: [], recentActivity: [],
};

describe('login', () => {
  it('sends visitors to the login page and opens the dashboard after login', async () => {
    fakeServer({ ...loggedInAs('PLANNER'), 'GET /auth/providers': { google: false }, 'POST /auth/login': createSession('PLANNER'), 'GET /dashboard': emptyDashboard });
    localStorage.clear();
    const user = renderApp('/dashboard');
    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'Secret123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('heading', { name: 'Namaste, Asha' })).toBeInTheDocument();
    expect(localStorage.getItem('eventcraft.refreshToken')).toBe('test-refresh-token');
  });

  it('shows why the login was refused', async () => {
    fakeServer({ 'POST /auth/login': new ErrorReply(401, 'INVALID_CREDENTIALS', 'Email or password is wrong') });
    const user = renderApp('/login');
    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email or password is wrong')).toBeInTheDocument();
  });

  it('checks the new password before anything is sent', async () => {
    const requests = fakeServer({});
    const user = renderApp('/register');
    await user.type(await screen.findByLabelText('Full name'), 'Asha Rao');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'alllowercase1');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Add an uppercase letter')).toBeInTheDocument();
    expect(requests.some(({ path }) => path === '/auth/register')).toBe(false);
  });

  it('keeps vendors out of the admin pages', async () => {
    const vendorDashboard = { vendor: null, newRequests: [], upcomingBookings: [], completedCount: 0, openTaskCount: 0, earnings: { received: 0, expected: 0 } };
    fakeServer({ ...loggedInAs('VENDOR'), 'GET /dashboard': vendorDashboard });
    renderApp('/admin/users');
    expect(await screen.findByText('Set up your business profile')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Users' })).not.toBeInTheDocument();
  });
});
