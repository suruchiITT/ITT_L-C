import { useState } from 'react';
import { z } from 'zod';
import { useAnswerInvitationMutation } from '@/api/invitationApi';
import type { GuestPortal } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { daysUntil, formatDay } from '@/lib/format';
import { mealPreferences, toOptions } from '@/lib/options';
import { optionalText, wholeNumber } from '@/lib/schemas';

const createRsvpSchema = (allowedPlusOnes: number) =>
  z.object({
    status: z.enum(['ATTENDING', 'DECLINED'], 'Please choose an answer'),
    mealPreference: z.union([z.literal('').transform(() => undefined), z.enum(mealPreferences)]),
    dietaryNotes: optionalText,
    plusOnes: wholeNumber(0, allowedPlusOnes),
  });

const answers = [
  { value: 'ATTENDING', label: 'Yes, I will be there' },
  { value: 'DECLINED', label: 'Sorry, I cannot come' },
] as const;

const thanks = { ATTENDING: 'We are happy that you will be there. You can still change your answer.', DECLINED: 'Thank you for letting us know. You can still change your answer.' };

interface RsvpFormProps {
  portal: GuestPortal;
  invitationToken: string;
}

export const RsvpForm = ({ portal: { guest, event }, invitationToken }: RsvpFormProps) => {
  const [answerInvitation] = useAnswerInvitationMutation();
  const [savedAnswer, setSavedAnswer] = useState(guest.rsvpStatus);
  const { form, field, submit, submitError, isBusy } = useFormSubmit({
    schema: createRsvpSchema(guest.plusOnes),
    defaultValues: {
      status: guest.rsvpStatus === 'PENDING' ? ('' as never) : guest.rsvpStatus, mealPreference: (guest.mealPreference ?? '') as never,
      dietaryNotes: guest.dietaryNotes ?? '', plusOnes: guest.attendingPlusOnes,
    },
    onSubmit: async (answer) => {
      const plusOnes = answer.status === 'ATTENDING' ? answer.plusOnes : 0;
      await answerInvitation({ invitationToken, eventId: event.id, guestId: guest.id, answer: { ...answer, plusOnes } }).unwrap();
      setSavedAnswer(answer.status);
    },
  });
  const lastDay = event.rsvpDeadline ?? event.startDate;
  if (daysUntil(lastDay) < 0) return <p>The time to answer ended on {formatDay(lastDay)}. Please contact the hosts.</p>;
  const isComing = form.watch('status') === 'ATTENDING';
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      <p className="text-muted">Dear {guest.name}, please answer by {formatDay(lastDay, { month: 'long' })}.</p>
      {savedAnswer !== 'PENDING' && <p role="status" className="rounded-lg bg-leaf-100 px-4 py-2 text-leaf-700">{thanks[savedAnswer]}</p>}
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="sr-only">Your answer</legend>
        {answers.map(({ value, label }) => (
          <label key={value} className="cursor-pointer rounded-lg border border-line p-4 text-center text-lg font-semibold has-checked:border-rani-600 has-checked:bg-rani-50 has-focus-visible:outline-2 has-focus-visible:outline-rani-600">
            <input type="radio" value={value} className="sr-only" {...form.register('status')} />
            {label}
          </label>
        ))}
      </fieldset>
      {form.formState.errors.status && <p role="alert" className="text-danger-600">{form.formState.errors.status.message}</p>}
      {isComing && (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Meal" options={toOptions(mealPreferences)} emptyLabel="No preference" {...field('mealPreference')} />
          {guest.plusOnes > 0 && <TextField label={`People you bring (up to ${guest.plusOnes})`} type="number" min={0} max={guest.plusOnes} {...field('plusOnes')} />}
          <TextField label="Allergies or food notes (optional)" className="sm:col-span-2" {...field('dietaryNotes')} />
        </div>
      )}
      <Button type="submit" className="w-full" isBusy={isBusy}>Send my answer</Button>
    </form>
  );
};
