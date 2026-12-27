import { useState } from 'react';
import type { Booking, Milestone, PaymentMethod } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogActions } from '@/components/ui/Dialog';
import { SelectField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { daysUntil, formatDay, formatMoment, formatMoney, humanize } from '@/lib/format';
import { paymentMethods, toOptions } from '@/lib/options';
import { useBookingStep } from './BookingActions';

const PayDialog = ({ bookingId, milestone, onClose }: { bookingId: string; milestone: Milestone; onClose: () => void }) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [reference, setReference] = useState('');
  const { takeStep, isBusy } = useBookingStep(bookingId);
  const savePayment = async () => {
    const body = { paymentMethod, reference: reference || undefined };
    if (await takeStep({ step: `milestones/${milestone.id}/pay`, body }, 'Payment recorded and added to the budget.')) onClose();
  };
  return (
    <Dialog title={`Record ${milestone.title.toLowerCase()}`} description={`Pay ${formatMoney(milestone.amount)} to the vendor yourself, then record it here.`} isOpen onClose={onClose}>
      <div className="space-y-4">
        <SelectField label="Paid by" options={toOptions(paymentMethods)} value={paymentMethod} onChange={({ target }) => setPaymentMethod(target.value as PaymentMethod)} />
        <TextField label="Reference (optional)" placeholder="UPI or bank reference" value={reference} onChange={({ target }) => setReference(target.value)} />
      </div>
      <DialogActions onCancel={onClose}><Button isBusy={isBusy} onClick={() => void savePayment()}>Record payment</Button></DialogActions>
    </Dialog>
  );
};

const describeMilestone = ({ status, paidAt, paymentMethod, dueDate }: Milestone): string => {
  if (status === 'PAID' && paidAt) return `Paid ${formatMoment(paidAt)} by ${humanize(paymentMethod ?? '').replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase())}`;
  return `Due ${formatDay(dueDate)}`;
};

export const PaymentPanel = ({ booking }: { booking: Booking }) => {
  const [paying, setPaying] = useState<Milestone | null>(null);
  const isPayable = booking.side === 'PLANNER' && ['CONTRACT_SIGNED', 'DEPOSIT_PAID', 'COMPLETED'].includes(booking.status);
  const isOverdue = ({ status, dueDate }: Milestone) => status === 'PENDING' && daysUntil(dueDate) < 0;
  return (
    <Panel title="Payments">
      <ul className="divide-y divide-line">
        {booking.milestones.map((milestone) => (
          <li key={milestone.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span><span className="font-semibold">{milestone.title}</span><span className="block text-sm text-muted">{describeMilestone(milestone)}</span></span>
            <span className="flex items-center gap-3">
              <span className="tabular font-semibold">{formatMoney(milestone.amount)}</span>
              <StatusBadge status={isOverdue(milestone) ? 'OVERDUE' : milestone.status} />
              {isPayable && milestone.status === 'PENDING' && <Button size="small" onClick={() => setPaying(milestone)}>Record payment</Button>}
            </span>
          </li>
        ))}
      </ul>
      {booking.status === 'CONFIRMED' && <p className="mt-3 text-sm text-muted">Payments can be recorded after the contract is uploaded.</p>}
      {paying && <PayDialog bookingId={booking.id} milestone={paying} onClose={() => setPaying(null)} />}
    </Panel>
  );
};
