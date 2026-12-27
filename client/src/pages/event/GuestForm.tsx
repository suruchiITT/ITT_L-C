import { z } from 'zod';
import { useSaveGuestMutation } from '@/api/guestApi';
import type { Guest } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { guestSides, priorities, toOptions } from '@/lib/options';
import { emailText, optionalPhone, optionalText, requiredText, wholeNumber } from '@/lib/schemas';

const guestSchema = z.object({
  name: requiredText('Enter a name', 100),
  email: z.union([z.literal(''), emailText]),
  phone: optionalPhone,
  side: z.enum(guestSides),
  group: optionalText,
  priority: z.enum(priorities),
  plusOnes: wholeNumber(0, 20),
});

export const GuestForm = ({ eventId, guest, onClose }: { eventId: string; guest?: Guest; onClose: () => void }) => {
  const [saveGuest] = useSaveGuestMutation();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: guestSchema,
    defaultValues: {
      name: guest?.name ?? '', email: guest?.email ?? '', phone: guest?.phone ?? '', side: guest?.side ?? 'BOTH',
      group: guest?.group ?? '', priority: guest?.priority ?? 'MEDIUM', plusOnes: guest?.plusOnes ?? 0,
    },
    onSubmit: async (details) => {
      await saveGuest({ eventId, guestId: guest?.id, details }).unwrap();
      onClose();
    },
  });
  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={submit}>
      {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
      <TextField label="Name" className="sm:col-span-2" {...field('name')} />
      <TextField label="Email (optional)" type="email" {...field('email')} />
      <TextField label="Phone (optional)" type="tel" {...field('phone')} />
      <SelectField label="Side" options={toOptions(guestSides)} {...field('side')} />
      <TextField label="Group (optional)" placeholder="Family, college, office" {...field('group')} />
      <SelectField label="Priority" options={toOptions(priorities)} {...field('priority')} />
      <TextField label="May bring" type="number" min={0} max={20} hint="Extra people besides the guest" {...field('plusOnes')} />
      <div className="sm:col-span-2">
        <DialogActions onCancel={onClose}><Button type="submit" isBusy={isBusy}>Save guest</Button></DialogActions>
      </div>
    </form>
  );
};
