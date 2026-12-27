import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { BudgetSummary, EventSummary, Guest, SeatingTable } from '@/api/types';
import { ErrorReply, fakeServer, loggedInAs, renderApp, type SentRequest } from '@/test/renderApp';

const event: EventSummary = {
  id: 'event-1', title: 'Asha Weds Dev', type: 'WEDDING', startDate: '2099-02-10T00:00:00.000Z', endDate: '2099-02-11T00:00:00.000Z', venue: 'Jaipur',
  status: 'PLANNING', totalBudget: 1_000_000, guestCountEstimate: 100, shareCode: 'share', emergencyContacts: [], permission: 'ADMIN', isOwner: true,
};

const budget: BudgetSummary = {
  totalBudget: 1_000_000, totalAllocated: 400_000, totalSpent: 420_000, totalCommitted: 0, remaining: 580_000, utilizationPercentage: 42, alertThresholds: [80, 100],
  categories: [{ category: 'CATERING', allocated: 400_000, spent: 420_000, committed: 0, variance: -20_000, utilizationPercentage: 105 }], pendingPayments: [],
};

const guest: Guest = { id: 'guest-1', name: 'Meera Shah', side: 'BRIDE', priority: 'MEDIUM', plusOnes: 1, rsvpStatus: 'PENDING', attendingPlusOnes: 0, tableId: null };
const table: SeatingTable = { id: 'table-1', name: 'Table 1', capacity: 8, usedSeats: 0 };

const eventReplies = (permission: EventSummary['permission'] = 'ADMIN') => ({ ...loggedInAs('PLANNER'), 'GET /events/event-1': { ...event, permission } });

describe('budget page', () => {
  const budgetReplies = { 'GET /events/event-1/budget/summary': budget, 'GET /events/event-1/expenses': [] };

  it('says when a category is over its limit', async () => {
    fakeServer({ ...eventReplies(), ...budgetReplies });
    renderApp('/events/event-1/budget');
    expect(await screen.findByText('Over by ₹20,000')).toBeInTheDocument();
  });

  it('asks before the same expense is saved twice', async () => {
    const answerExpense = ({ body }: SentRequest) =>
      (body as { allowDuplicate: boolean }).allowDuplicate ? { id: 'expense-1' } : new ErrorReply(409, 'DUPLICATE_EXPENSE', 'This expense looks like one you already added');
    fakeServer({ ...eventReplies(), ...budgetReplies, 'POST /events/event-1/expenses': answerExpense });
    const user = renderApp('/events/event-1/budget');
    await user.click(await screen.findByRole('button', { name: 'Add expense' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Paid for'), 'Flowers');
    await user.type(dialog.getByLabelText('Amount (₹)'), '5000');
    await user.selectOptions(dialog.getByLabelText('Category'), 'DECORATION');
    await user.click(dialog.getByRole('button', { name: 'Add expense' }));
    await user.click(await dialog.findByRole('button', { name: 'Add it anyway' }));
    expect(await screen.findByText('Expense added.')).toBeInTheDocument();
  });

  it('links an expense to one of the vendors of the event', async () => {
    const booking = { id: 'booking-1', vendorId: 'vendor-1', status: 'CONFIRMED', vendor: { id: 'vendor-1', businessName: 'Rasoi Royal' } };
    const requests = fakeServer({ ...eventReplies(), ...budgetReplies, 'GET /events/event-1/bookings': [booking], 'POST /events/event-1/expenses': { id: 'expense-1' } });
    const user = renderApp('/events/event-1/budget');
    await user.click(await screen.findByRole('button', { name: 'Add expense' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Paid for'), 'Extra plates');
    await user.type(dialog.getByLabelText('Amount (₹)'), '9000');
    await user.selectOptions(dialog.getByLabelText('Category'), 'CATERING');
    await user.selectOptions(await dialog.findByLabelText('Vendor (optional)'), 'Rasoi Royal');
    await user.click(dialog.getByRole('button', { name: 'Add expense' }));
    expect(await screen.findByText('Expense added.')).toBeInTheDocument();
    expect(requests.find(({ path, method }) => method === 'POST' && path.endsWith('/expenses'))?.body).toMatchObject({ vendorId: 'vendor-1' });
  });

  it('hides editing from co-planners who may only look', async () => {
    fakeServer({ ...eventReplies('VIEW'), ...budgetReplies });
    renderApp('/events/event-1/budget');
    expect(await screen.findByText('Over by ₹20,000')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add expense' })).not.toBeInTheDocument();
  });
});

describe('seating page', () => {
  it('seats a guest without dragging', async () => {
    const requests = fakeServer({
      ...eventReplies(), 'GET /events/event-1/tables': [table], 'GET /events/event-1/guests': [guest], 'PUT /events/event-1/seating': { ...guest, tableId: 'table-1' },
    });
    const user = renderApp('/events/event-1/seating');
    await user.selectOptions(await screen.findByLabelText('Table of Meera Shah'), 'Table 1');
    expect(requests.find(({ method }) => method === 'PUT')?.body).toEqual({ guestId: 'guest-1', tableId: 'table-1' });
  });
});
