import { Link } from 'react-router-dom';
import type { Booking, PendingPayment } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { formatDay, formatMoney, humanize } from '@/lib/format';

/** Planners see the vendor's name first; vendors see the event's name first. */
export const BookingRow = ({ booking, viewer }: { booking: Booking; viewer: 'PLANNER' | 'VENDOR' }) => {
  const { id, vendor, event, category, requestedDate, quoteAmount, status } = booking;
  const title = viewer === 'PLANNER' ? vendor?.businessName : event?.title;
  const place = viewer === 'PLANNER' ? humanize(category) : event?.venue;
  return (
    <li>
      <Link to={`/bookings/${id}`} className="group flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
        <span className="min-w-0">
          <span className="block font-semibold group-hover:text-rani-700 group-hover:underline">{title}</span>
          <span className="text-sm text-muted">
            {place} · {formatDay(requestedDate)}
          </span>
        </span>
        <span className="flex items-center gap-3">
          {quoteAmount !== null && <span className="tabular font-semibold">{formatMoney(quoteAmount)}</span>}
          <StatusBadge status={status} />
        </span>
      </Link>
    </li>
  );
};

export const PaymentRow = ({ payment }: { payment: PendingPayment }) => (
  <li>
    <Link to={`/bookings/${payment.bookingId}`} className="group flex items-center justify-between gap-4 py-2.5">
      <span className="min-w-0">
        <span className="block font-medium group-hover:text-rani-700 group-hover:underline">{payment.vendorName}</span>
        <span className={cn('text-sm', payment.isOverdue ? 'font-semibold text-danger-600' : 'text-muted')}>
          {payment.title}, {payment.isOverdue ? 'was due' : 'due'} {formatDay(payment.dueDate)}
        </span>
      </span>
      <span className="tabular font-semibold">{formatMoney(payment.amount)}</span>
    </Link>
  </li>
);
