import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Booking } from '@/api/types';
import { fakeServer, loggedInAs, renderApp } from '@/test/renderApp';

const quotedBooking: Booking = {
  id: 'booking-1', eventId: 'event-1', vendorId: 'vendor-1', category: 'CATERING', requestedDate: '2099-02-10T00:00:00.000Z', status: 'QUOTED',
  offers: [{ offeredBy: 'VENDOR', amount: 450_000, createdAt: '2026-01-05T10:00:00.000Z' }], quoteAmount: 450_000, milestones: [],
  createdAt: '2026-01-02T10:00:00.000Z', side: 'PLANNER',
  vendor: { id: 'vendor-1', businessName: 'Rasoi Royal', category: 'CATERING', userId: 'user-9', ratingAverage: 4.5 },
  event: { id: 'event-1', title: 'Asha Weds Dev', venue: 'Jaipur', startDate: '2099-02-10T00:00:00.000Z', endDate: '2099-02-11T00:00:00.000Z' },
};

describe('booking page', () => {
  it('lets the planner confirm a quote', async () => {
    const requests = fakeServer({ ...loggedInAs('PLANNER'), 'GET /bookings/booking-1': quotedBooking, 'PUT /bookings/booking-1/confirm': { ...quotedBooking, status: 'CONFIRMED' } });
    const user = renderApp('/bookings/booking-1');
    await user.click(await screen.findByRole('button', { name: 'Confirm for ₹4,50,000' }));
    expect(await screen.findByText('Vendor confirmed.')).toBeInTheDocument();
    expect(requests.some(({ method, path }) => method === 'PUT' && path === '/bookings/booking-1/confirm')).toBe(true);
  });

  it('offers the vendor a quote form but no confirm button', async () => {
    fakeServer({ ...loggedInAs('VENDOR'), 'GET /bookings/booking-1': { ...quotedBooking, side: 'VENDOR' } });
    renderApp('/bookings/booking-1');
    expect(await screen.findByRole('button', { name: 'Send quote' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confirm for/ })).not.toBeInTheDocument();
  });

  it('tells the vendor what happens after the deposit is paid', async () => {
    fakeServer({ ...loggedInAs('VENDOR'), 'GET /bookings/booking-1': { ...quotedBooking, side: 'VENDOR', status: 'DEPOSIT_PAID' } });
    renderApp('/bookings/booking-1');
    expect(await screen.findByText(/The planner completes the booking after your work is done/)).toBeInTheDocument();
  });

  it('asks for the deposit before a booking can be completed, even on the event day', async () => {
    const dueBooking = { ...quotedBooking, status: 'CONTRACT_SIGNED', requestedDate: '2026-01-10T00:00:00.000Z' };
    fakeServer({ ...loggedInAs('PLANNER'), 'GET /bookings/booking-1': dueBooking });
    renderApp('/bookings/booking-1');
    expect(await screen.findByText(/Pay the deposit to the vendor/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mark as completed' })).not.toBeInTheDocument();
  });

  it('needs a reason before a booking can be cancelled', async () => {
    const requests = fakeServer({ ...loggedInAs('PLANNER'), 'GET /bookings/booking-1': quotedBooking, 'PUT /bookings/booking-1/cancel': { ...quotedBooking, status: 'CANCELLED' } });
    const user = renderApp('/bookings/booking-1');
    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = within(await screen.findByRole('dialog'));
    const cancelButton = dialog.getByRole('button', { name: 'Cancel booking' });
    expect(cancelButton).toBeDisabled();
    await user.type(dialog.getByLabelText('Reason'), 'We changed the date');
    await user.click(cancelButton);
    expect(await screen.findByText('Booking cancelled.')).toBeInTheDocument();
    expect(requests.find(({ path }) => path.endsWith('/cancel'))?.body).toEqual({ reason: 'We changed the date' });
  });
});
