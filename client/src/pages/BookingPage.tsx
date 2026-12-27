import { MessageCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Booking } from '@/api/types';
import { useGetBookingQuery, useOpenBookingChatMutation } from '@/api/vendorApi';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { QueryView } from '@/components/ui/Feedback';
import { Details, PageHeader, Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { formatDay, formatMoment, formatMoney, humanize } from '@/lib/format';
import { BookingActions } from './booking/BookingActions';
import { BookingReview } from './booking/BookingReview';
import { PaymentPanel } from './booking/PaymentPanel';

const steps: Booking['status'][] = ['REQUESTED', 'QUOTED', 'CONFIRMED', 'CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED'];

/** Negotiating is a round trip around "Quoted", so it shares that step. */
const ProgressSteps = ({ status }: { status: Booking['status'] }) => {
  const currentIndex = steps.indexOf(status === 'NEGOTIATING' ? 'QUOTED' : status);
  return (
    <ol className="mb-6 grid grid-cols-6 gap-1">
      {steps.map((step, index) => (
        <li key={step} aria-current={index === currentIndex ? 'step' : undefined}>
          <span className={cn('block h-1.5 rounded-full', index <= currentIndex ? 'bg-rani-600' : 'bg-line')} aria-hidden />
          <span className={cn('mt-1 block text-sm max-sm:sr-only', index === currentIndex ? 'font-bold' : 'text-muted')}>{humanize(step)}</span>
        </li>
      ))}
    </ol>
  );
};

const OfferHistory = ({ booking }: { booking: Booking }) => (
  <Panel title="Quotes and offers">
    {booking.offers.length === 0 && <p className="text-muted">The vendor has not sent a quote yet.</p>}
    <ol className="space-y-3">
      {booking.offers.map(({ offeredBy, amount, note, createdAt }) => (
        <li key={createdAt} className={cn('rounded-lg px-4 py-3', offeredBy === 'VENDOR' ? 'mr-8 bg-surface' : 'ml-8 bg-rani-50')}>
          <p className="flex flex-wrap justify-between gap-2">
            <span className="font-semibold">{offeredBy === 'VENDOR' ? booking.vendor?.businessName : 'Planner'} {offeredBy === 'VENDOR' ? 'quoted' : 'asked for'} {formatMoney(amount)}</span>
            <span className="text-sm text-muted">{formatMoment(createdAt)}</span>
          </p>
          {note && <p>{note}</p>}
        </li>
      ))}
    </ol>
  </Panel>
);

const RequestDetails = ({ booking }: { booking: Booking }) => {
  const { event, subEvent, requestedDate, message, contractUrl, cancellationReason } = booking;
  const eventName = booking.side === 'PLANNER' ? <Link to={`/events/${booking.eventId}`} className="text-rani-700 underline">{event?.title}</Link> : event?.title;
  return (
    <Panel title="Request">
      <Details
        items={[
          { label: 'Event', value: eventName },
          { label: 'For', value: subEvent?.title ?? 'The whole event' },
          { label: 'Day', value: formatDay(requestedDate, { weekday: 'long' }) },
          { label: 'Venue', value: event?.venue },
          { label: 'Package', value: booking.package ?? 'Not decided' },
          { label: 'Contract', value: contractUrl ? <a href={contractUrl} target="_blank" rel="noreferrer" className="text-rani-700 underline">Open contract</a> : 'Not uploaded' },
        ]}
      />
      {message && <p className="mt-4 border-t border-line pt-3 whitespace-pre-line">{message}</p>}
      {cancellationReason && <p className="mt-4 rounded-lg bg-danger-100 px-3 py-2 text-danger-600">Cancelled: {cancellationReason}</p>}
    </Panel>
  );
};

const ChatButton = ({ bookingId }: { bookingId: string }) => {
  const [openBookingChat] = useOpenBookingChatMutation();
  const { run, isBusy } = useAction();
  const navigate = useNavigate();
  const openChat = async () => {
    const conversation = await run(() => openBookingChat(bookingId).unwrap());
    if (conversation) navigate(`/messages/${conversation.id}`);
  };
  return <Button variant="secondary" isBusy={isBusy} icon={<MessageCircle className="size-4" />} onClick={() => void openChat()}>Open chat</Button>;
};

const BookingContent = ({ booking }: { booking: Booking }) => (
  <>
    <PageHeader
      title={(booking.side === 'PLANNER' ? booking.vendor?.businessName : booking.event?.title) ?? 'Booking'}
      description={<span className="inline-flex flex-wrap items-center gap-2">{humanize(booking.category)} <StatusBadge status={booking.status} /></span>}
      action={<ChatButton bookingId={booking.id} />}
    />
    {booking.status !== 'CANCELLED' && <ProgressSteps status={booking.status} />}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-5">
        <OfferHistory booking={booking} />
        {booking.milestones.length > 0 && <PaymentPanel booking={booking} />}
        {booking.status === 'COMPLETED' && <BookingReview booking={booking} />}
      </div>
      <div className="space-y-5">
        <BookingActions booking={booking} />
        <RequestDetails booking={booking} />
      </div>
    </div>
  </>
);

const BookingPage = () => {
  const { bookingId = '' } = useParams();
  return <QueryView query={useGetBookingQuery(bookingId)}>{(booking) => <BookingContent booking={booking} />}</QueryView>;
};

export default BookingPage;
