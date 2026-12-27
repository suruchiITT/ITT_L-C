import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { z } from 'zod';
import { useDeleteSubEventMutation, useListSubEventsQuery, useSaveSubEventMutation } from '@/api/eventApi';
import type { EventSummary, SubEvent } from '@/api/types';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog, Dialog, DialogActions } from '@/components/ui/Dialog';
import { EmptyState, ErrorNote, QueryView } from '@/components/ui/Feedback';
import { TextAreaField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { formatDay, formatTime, toDateInput } from '@/lib/format';
import { optionalText, requiredDate, requiredText } from '@/lib/schemas';
import { useEventContext } from './EventLayout';
import { ScheduleItems } from './ScheduleItems';

const subEventSchema = z.object({
  title: requiredText('Name the ceremony', 150),
  date: requiredDate('Choose a day'),
  startTime: requiredDate('Choose a start time'),
  endTime: requiredDate('Choose an end time'),
  venue: optionalText,
  description: optionalText,
});

interface CeremonyFormProps {
  event: EventSummary;
  subEvent?: SubEvent;
  onClose: () => void;
}

const CeremonyForm = ({ event, subEvent, onClose }: CeremonyFormProps) => {
  const [saveSubEvent] = useSaveSubEventMutation();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: subEventSchema,
    defaultValues: {
      title: subEvent?.title ?? '', date: toDateInput(subEvent?.date ?? event.startDate), startTime: subEvent?.startTime ?? '18:00',
      endTime: subEvent?.endTime ?? '22:00', venue: subEvent?.venue ?? '', description: subEvent?.description ?? '',
    },
    onSubmit: async (details) => {
      await saveSubEvent({ eventId: event.id, subEventId: subEvent?.id, details }).unwrap();
      onClose();
    },
  });
  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={submit}>
      {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
      <TextField label="Ceremony or session" className="sm:col-span-2" {...field('title')} />
      <TextField label="Day" type="date" min={toDateInput(event.startDate)} max={toDateInput(event.endDate)} className="sm:col-span-2" {...field('date')} />
      <TextField label="Starts" type="time" {...field('startTime')} />
      <TextField label="Ends" type="time" {...field('endTime')} />
      <TextField label="Venue (optional)" placeholder={event.venue} className="sm:col-span-2" {...field('venue')} />
      <TextAreaField label="Notes (optional)" className="sm:col-span-2" {...field('description')} />
      <div className="sm:col-span-2">
        <DialogActions onCancel={onClose}>
          <Button type="submit" isBusy={isBusy}>Save</Button>
        </DialogActions>
      </div>
    </form>
  );
};

const CeremonyCard = ({ subEvent, onEdit, onDelete }: { subEvent: SubEvent; onEdit: () => void; onDelete: () => void }) => {
  const { event, canEdit } = useEventContext();
  const { title, date, startTime, endTime, venue, description } = subEvent;
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl leading-tight">{title}</h2>
          <p className="text-muted">
            {formatDay(date, { weekday: 'long' })}, {formatTime(startTime)} to {formatTime(endTime)}
            <br />
            {venue || event.venue}
          </p>
        </div>
        {canEdit && (
          <div className="flex">
            <IconButton label={`Edit ${title}`} icon={<Pencil className="size-4" />} onClick={onEdit} />
            <IconButton label={`Delete ${title}`} icon={<Trash2 className="size-4" />} onClick={onDelete} />
          </div>
        )}
      </div>
      {description && <p className="mt-2">{description}</p>}
      <ScheduleItems eventId={event.id} subEvent={subEvent} canEdit={canEdit} />
    </Panel>
  );
};

const SchedulePage = () => {
  const { event, canEdit } = useEventContext();
  const [openForm, setOpenForm] = useState<{ subEvent?: SubEvent } | null>(null);
  const [deleting, setDeleting] = useState<SubEvent | null>(null);
  const [deleteSubEvent] = useDeleteSubEventMutation();
  const { run, isBusy } = useAction();
  const confirmDelete = async () => {
    if (deleting) await run(() => deleteSubEvent({ eventId: event.id, subEventId: deleting.id }).unwrap(), `${deleting.title} was removed.`);
    setDeleting(null);
  };
  const addButton = canEdit && <Button icon={<CalendarPlus className="size-5" />} onClick={() => setOpenForm({})}>Add ceremony</Button>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Plan each ceremony minute by minute. The same list guides everyone on the day.</p>
        {addButton}
      </div>
      <QueryView query={useListSubEventsQuery(event.id)}>
        {(subEvents) =>
          subEvents.length === 0 ? (
            <EmptyState title="No ceremonies yet" action={addButton}>Add functions such as mehendi, sangeet or a keynote.</EmptyState>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              {subEvents.map((subEvent) => (
                <CeremonyCard key={subEvent.id} subEvent={subEvent} onEdit={() => setOpenForm({ subEvent })} onDelete={() => setDeleting(subEvent)} />
              ))}
            </div>
          )
        }
      </QueryView>
      <Dialog title={openForm?.subEvent ? 'Edit ceremony' : 'Add ceremony'} isOpen={openForm !== null} onClose={() => setOpenForm(null)}>
        <CeremonyForm event={event} subEvent={openForm?.subEvent} onClose={() => setOpenForm(null)} />
      </Dialog>
      <ConfirmDialog
        title={`Remove ${deleting?.title}?`} description="Its minute-by-minute plan is removed too." confirmLabel="Remove"
        isOpen={deleting !== null} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}
      />
    </>
  );
};

export default SchedulePage;
