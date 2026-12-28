import { useState } from 'react';
import type { Booking } from '@/api/types';
import { type BookingStep, useMoveBookingMutation } from '@/api/vendorApi';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogActions } from '@/components/ui/Dialog';
import { TextAreaField } from '@/components/ui/Fields';
import { FileUpload } from '@/components/ui/FileUpload';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { daysUntil, formatDay, formatMoney } from '@/lib/format';
import { OfferForm } from './OfferForm';

export const useBookingStep = (bookingId: string) => {
  const [moveBooking] = useMoveBookingMutation();
  const { run, isBusy } = useAction();
  const takeStep = (step: BookingStep, successMessage: string) => run(() => moveBooking({ bookingId, ...step }).unwrap(), successMessage);
  return { takeStep, isBusy };
};

const CancelButton = ({ booking }: { booking: Booking }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const { takeStep, isBusy } = useBookingStep(booking.id);
  const cancel = async () => {
    if (await takeStep({ step: 'cancel', body: { reason } }, 'Booking cancelled.')) setIsOpen(false);
  };
  return (
    <>
      <Button variant="danger" onClick={() => setIsOpen(true)}>Cancel booking</Button>
      <Dialog title="Cancel this booking?" description="Unpaid payments are dropped. The other side is told your reason." isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <TextAreaField label="Reason" value={reason} onChange={({ target }) => setReason(target.value)} />
        <DialogActions onCancel={() => setIsOpen(false)}>
          <Button variant="danger" disabled={!reason.trim()} isBusy={isBusy} onClick={() => void cancel()}>Cancel booking</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

const isBeforeDay = ({ requestedDate }: Booking) => daysUntil(requestedDate) > 0;

/** What the vendor can expect once the contract is there. The planner takes the remaining steps. */
const VendorWaiting = ({ booking }: { booking: Booking }) => {
  if (booking.status === 'CONTRACT_SIGNED') return <p>The contract is saved. Waiting for the planner to pay the deposit.</p>;
  if (isBeforeDay(booking)) return <p>All set for {formatDay(booking.requestedDate)}. The planner completes the booking after your work is done.</p>;
  return <p>Waiting for the planner to mark this booking as completed.</p>;
};

const VendorStep = ({ booking }: { booking: Booking }) => {
  if (booking.status === 'CONFIRMED') return null;
  if (booking.status === 'CONTRACT_SIGNED' || booking.status === 'DEPOSIT_PAID') return <VendorWaiting booking={booking} />;
  const latestAsk = booking.offers.findLast(({ offeredBy }) => offeredBy === 'PLANNER')?.amount;
  return (
    <>
      <p className="mb-3">{booking.status === 'NEGOTIATING' ? `The planner asked for ${formatMoney(latestAsk ?? 0)}. Send your answer as a new quote.` : 'Send your price. You can change it until the planner confirms.'}</p>
      <OfferForm bookingId={booking.id} step="quote" label="Your price (₹)" buttonText="Send quote" initialAmount={booking.status === 'NEGOTIATING' ? latestAsk : (booking.quoteAmount ?? undefined)} />
    </>
  );
};

const PlannerStep = ({ booking }: { booking: Booking }) => {
  const { takeStep, isBusy } = useBookingStep(booking.id);
  if (booking.status === 'REQUESTED') return <p>Waiting for {booking.vendor?.businessName} to send a quote.</p>;
  if (booking.status === 'NEGOTIATING') return <p>Your offer was sent. Waiting for a new quote.</p>;
  if (booking.status === 'QUOTED') {
    return (
      <>
        <p className="mb-3">The price is <strong>{formatMoney(booking.quoteAmount ?? 0)}</strong>. Confirming books the vendor and creates three payments.</p>
        <Button className="w-full" isBusy={isBusy} onClick={() => void takeStep({ step: 'confirm', body: {} }, 'Vendor confirmed.')}>Confirm for {formatMoney(booking.quoteAmount ?? 0)}</Button>
        <details className="mt-4">
          <summary className="font-semibold text-rani-700">Ask for another price</summary>
          <div className="mt-3"><OfferForm bookingId={booking.id} step="counter-offer" label="Your offer (₹)" buttonText="Send offer" /></div>
        </details>
      </>
    );
  }
  if (booking.status === 'CONTRACT_SIGNED') return <p>Pay the deposit to the vendor, then record it under Payments.</p>;
  if (booking.status !== 'DEPOSIT_PAID') return null;
  if (isBeforeDay(booking)) return <p>All set for {formatDay(booking.requestedDate)}. You can complete the booking on that day.</p>;
  return <Button className="w-full" isBusy={isBusy} onClick={() => void takeStep({ step: 'complete' }, 'Booking completed.')}>Mark as completed</Button>;
};

const ContractStep = ({ booking }: { booking: Booking }) => {
  const { takeStep } = useBookingStep(booking.id);
  return (
    <>
      <p className="mb-3">Upload the signed contract. Payments open after that.</p>
      <FileUpload label="Upload contract" onUploaded={({ url }) => void takeStep({ step: 'contract', body: { contractUrl: url } }, 'Contract saved.')} />
    </>
  );
};

/** Shows only what this person can do next. */
export const BookingActions = ({ booking }: { booking: Booking }) => {
  const isFinished = booking.status === 'COMPLETED' || booking.status === 'CANCELLED';
  if (isFinished) return null;
  return (
    <Panel title="Next step">
      {booking.status === 'CONFIRMED' && <ContractStep booking={booking} />}
      {booking.side === 'VENDOR' ? <VendorStep booking={booking} /> : <PlannerStep booking={booking} />}
      <div className="mt-5 border-t border-line pt-4"><CancelButton booking={booking} /></div>
    </Panel>
  );
};
