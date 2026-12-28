import { z } from 'zod';
import { useListGuestUpdatesQuery, useSendGuestUpdateMutation } from '@/api/guestApi';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { countLabel, formatMoment } from '@/lib/format';
import { guestSides, rsvpOptions, toOptions } from '@/lib/options';
import { optionalText, requiredText } from '@/lib/schemas';

const updateSchema = z.object({
  subject: requiredText('Enter a subject', 150),
  message: requiredText('Write the message', 3000),
  side: optionalText,
  rsvpStatus: optionalText,
});

export const GuestUpdateForm = ({ eventId, onClose }: { eventId: string; onClose: () => void }) => {
  const [sendGuestUpdate] = useSendGuestUpdateMutation();
  const { data: sentUpdates = [] } = useListGuestUpdatesQuery(eventId);
  const showToast = useToast();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: updateSchema,
    defaultValues: { subject: '', message: '', side: '', rsvpStatus: '' },
    onSubmit: async ({ subject, message, ...segment }) => {
      const { recipientIds = [] } = await sendGuestUpdate({ eventId, subject, message, segment }).unwrap();
      showToast(`Sent to ${countLabel(recipientIds.length, 'guest')}.`);
      onClose();
    },
  });
  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={submit}>
      {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
      <SelectField label="Side" options={toOptions(guestSides)} emptyLabel="Every side" {...field('side')} />
      <SelectField label="Answer" options={rsvpOptions} emptyLabel="Every answer" {...field('rsvpStatus')} />
      <TextField label="Subject" className="sm:col-span-2" {...field('subject')} />
      <TextAreaField label="Message" rows={5} className="sm:col-span-2" {...field('message')} />
      {sentUpdates.length > 0 && (
        <details className="text-sm sm:col-span-2">
          <summary className="font-semibold text-rani-700">Sent before ({sentUpdates.length})</summary>
          <ul className="mt-2 space-y-1">{sentUpdates.map(({ id, subject, createdAt }) => <li key={id}>{subject}, {formatMoment(createdAt)}</li>)}</ul>
        </details>
      )}
      <div className="sm:col-span-2">
        <DialogActions onCancel={onClose}><Button type="submit" isBusy={isBusy}>Send update</Button></DialogActions>
      </div>
    </form>
  );
};
