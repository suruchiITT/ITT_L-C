import { z } from 'zod';
import { useMoveBookingMutation } from '@/api/vendorApi';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextAreaField, TextField } from '@/components/ui/Fields';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { optionalText, positiveAmount } from '@/lib/schemas';

interface OfferFormProps {
  bookingId: string;
  step: 'quote' | 'counter-offer';
  label: string;
  buttonText: string;
  initialAmount?: number;
}

const offerSchema = z.object({ amount: positiveAmount, note: optionalText });

export const OfferForm = ({ bookingId, step, label, buttonText, initialAmount }: OfferFormProps) => {
  const [moveBooking] = useMoveBookingMutation();
  const showToast = useToast();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: offerSchema,
    defaultValues: { amount: initialAmount ?? ('' as never), note: '' },
    onSubmit: async (body) => {
      await moveBooking({ bookingId, step, body }).unwrap();
      showToast('Sent.');
    },
  });
  return (
    <form className="space-y-3" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label={label} type="number" min={0} {...field('amount')} />
      <TextAreaField label="Note (optional)" rows={2} {...field('note')} />
      <Button type="submit" className="w-full" isBusy={isBusy}>{buttonText}</Button>
    </form>
  );
};
