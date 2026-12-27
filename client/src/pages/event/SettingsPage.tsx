import { Copy, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useDeleteEventMutation, useUpdateEventMutation } from '@/api/eventApi';
import type { EventSummary } from '@/api/types';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction, useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { toDateInput } from '@/lib/format';
import { eventStatuses, toOptions } from '@/lib/options';
import { phoneText, requiredDate, requiredText, wholeNumber } from '@/lib/schemas';
import { CoPlanners } from './CoPlanners';
import { useEventContext } from './EventLayout';

const settingsSchema = z.object({
  title: requiredText('Give the event a name', 150),
  venue: requiredText('Enter the venue or city'),
  startDate: requiredDate('Choose the first day'),
  endDate: requiredDate('Choose the last day'),
  rsvpDeadline: z.string().transform((date) => date || null),
  guestCountEstimate: wholeNumber(0, 100_000),
  status: z.enum(eventStatuses),
  description: z.string().trim(),
  emergencyContacts: z.array(z.object({ name: requiredText('Name'), role: requiredText('Role'), phone: phoneText })),
});

type SettingsValues = z.infer<typeof settingsSchema>;

const toSettings = (event: EventSummary) => ({
  title: event.title, venue: event.venue, startDate: toDateInput(event.startDate), endDate: toDateInput(event.endDate),
  rsvpDeadline: toDateInput(event.rsvpDeadline), guestCountEstimate: event.guestCountEstimate, status: event.status,
  description: event.description ?? '', emergencyContacts: event.emergencyContacts.map(({ name, role, phone }) => ({ name, role, phone })),
});

const SettingsForm = ({ event, canEdit }: { event: EventSummary; canEdit: boolean }) => {
  const [updateEvent] = useUpdateEventMutation();
  const showToast = useToast();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<SettingsValues>({
    schema: settingsSchema,
    defaultValues: toSettings(event),
    onSubmit: async (values) => {
      await updateEvent({ eventId: event.id, ...values }).unwrap();
      showToast('Event saved.');
    },
  });
  const contacts = useFieldArray({ control: form.control, name: 'emergencyContacts' });
  return (
    <form noValidate onSubmit={submit}>
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
        {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
        <TextField label="Event name" className="sm:col-span-2" {...field('title')} />
        <TextField label="First day" type="date" {...field('startDate')} />
        <TextField label="Last day" type="date" {...field('endDate')} />
        <TextField label="Venue or city" className="sm:col-span-2" {...field('venue')} />
        <TextField label="RSVP deadline" type="date" {...field('rsvpDeadline')} />
        <TextField label="Guests expected" type="number" min={0} {...field('guestCountEstimate')} />
        <SelectField label="Status" options={toOptions(eventStatuses)} {...field('status')} />
        <TextAreaField label="Description" className="sm:col-span-2" hint="Shown on the page you can share." {...field('description')} />
        <div className="space-y-3 sm:col-span-2">
          <p className="font-semibold">Emergency contacts</p>
          {contacts.fields.map(({ id }, index) => (
            <div key={id} className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <TextField label="Name" isLabelHidden placeholder="Name" {...field(`emergencyContacts.${index}.name`)} />
              <TextField label="Role" isLabelHidden placeholder="Role, for example doctor" {...field(`emergencyContacts.${index}.role`)} />
              <TextField label="Phone" isLabelHidden type="tel" placeholder="Phone" {...field(`emergencyContacts.${index}.phone`)} />
              <IconButton label="Remove contact" icon={<Trash2 className="size-4" />} onClick={() => contacts.remove(index)} />
            </div>
          ))}
          <Button variant="secondary" size="small" icon={<Plus className="size-4" />} onClick={() => contacts.append({ name: '', role: '', phone: '' })}>Add contact</Button>
        </div>
        {canEdit && <Button type="submit" className="sm:col-span-2 sm:justify-self-end" isBusy={isBusy}>Save changes</Button>}
      </fieldset>
    </form>
  );
};

const SharePanel = ({ shareCode }: { shareCode: string }) => {
  const { run } = useAction();
  const link = `${window.location.origin}/share/${shareCode}`;
  return (
    <Panel title="Public page">
      <p className="mb-3 text-muted">Anyone with this link sees the dates, venue and schedule. Budget, guests and contacts stay private.</p>
      <a href={link} target="_blank" rel="noreferrer" className="break-all font-semibold text-rani-700 underline">{link}</a>
      <Button variant="secondary" size="small" className="mt-3 flex" icon={<Copy className="size-4" />} onClick={() => void run(() => navigator.clipboard.writeText(link), 'Link copied.')}>Copy link</Button>
    </Panel>
  );
};

const DeletePanel = ({ event }: { event: EventSummary }) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [deleteEvent] = useDeleteEventMutation();
  const { run, isBusy } = useAction();
  const navigate = useNavigate();
  const confirmDelete = async () => {
    const result = await run(() => deleteEvent(event.id).unwrap(), `${event.title} was deleted.`);
    setIsConfirming(false);
    if (result) navigate('/events');
  };
  return (
    <Panel title="Delete event">
      <p className="mb-3 text-muted">Removes the event with its guests, budget, tasks and chats. This cannot be undone.</p>
      <Button variant="danger" onClick={() => setIsConfirming(true)}>Delete this event</Button>
      <ConfirmDialog
        title={`Delete ${event.title}?`} description="Everything in this event is removed for all co-planners. This cannot be undone." confirmLabel="Delete event"
        isOpen={isConfirming} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setIsConfirming(false)}
      />
    </Panel>
  );
};

const SettingsPage = () => {
  const { event, canEdit } = useEventContext();
  const isAdmin = event.permission === 'ADMIN';
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title="Event details"><SettingsForm event={event} canEdit={canEdit} /></Panel>
      <div className="space-y-5">
        <CoPlanners eventId={event.id} canManage={isAdmin} />
        <SharePanel shareCode={event.shareCode} />
        {isAdmin && <DeletePanel event={event} />}
      </div>
    </div>
  );
};

export default SettingsPage;
