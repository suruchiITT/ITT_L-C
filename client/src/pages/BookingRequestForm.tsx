import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { useListEventsQuery, useListSubEventsQuery } from '@/api/eventApi';
import type { EventSummary, Vendor } from '@/api/types';
import { useRequestBookingMutation } from '@/api/vendorApi';
import { Button, LinkButton } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { EmptyState, ErrorNote, QueryView } from '@/components/ui/Feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { formatMoney, toDateInput } from '@/lib/format';
import { optionalText, requiredDate, requiredText } from '@/lib/schemas';

const requestSchema = z.object({
  eventId: requiredText('Choose an event'),
  subEventId: optionalText,
  requestedDate: requiredDate('Choose a day'),
  package: optionalText,
  message: optionalText,
});

interface RequestFormProps {
  vendor: Vendor;
  events: EventSummary[];
  onClose: () => void;
}

const RequestForm = ({ vendor, events, onClose }: RequestFormProps) => {
  const [searchParams] = useSearchParams();
  const firstEvent = events.find(({ id }) => id === searchParams.get('eventId')) ?? events[0];
  const [requestBooking] = useRequestBookingMutation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { form, field, submit, submitError, isBusy } = useFormSubmit({
    schema: requestSchema,
    defaultValues: { eventId: firstEvent.id, subEventId: '', requestedDate: toDateInput(firstEvent.startDate), package: '', message: '' },
    onSubmit: async ({ eventId, ...details }) => {
      const booking = await requestBooking({ eventId, details: { ...details, vendorId: vendor.id } }).unwrap();
      showToast('Request sent. You will be notified when the vendor answers.');
      navigate(`/bookings/${booking.id}`);
    },
  });
  const event = events.find(({ id }) => id === form.watch('eventId')) ?? firstEvent;
  const { data: subEvents = [] } = useListSubEventsQuery(event.id);

  const changeEvent = (eventId: string) => {
    form.setValue('subEventId', '');
    form.setValue('requestedDate', toDateInput(events.find(({ id }) => id === eventId)?.startDate));
  };
  /** The day of a booking always follows the chosen ceremony. */
  const changeCeremony = (subEventId: string) => {
    const subEvent = subEvents.find(({ id }) => id === subEventId);
    if (subEvent) form.setValue('requestedDate', toDateInput(subEvent.date));
  };
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <SelectField label="Event" options={events.map(({ id, title }) => ({ value: id, label: title }))} {...field('eventId')} onChange={(change) => { void form.register('eventId').onChange(change); changeEvent(change.target.value); }} />
      <SelectField label="For" options={subEvents.map(({ id, title }) => ({ value: id, label: title }))} emptyLabel="The whole event" {...field('subEventId')} onChange={(change) => { void form.register('subEventId').onChange(change); changeCeremony(change.target.value); }} />
      <TextField label="Day" type="date" min={toDateInput(event.startDate)} max={toDateInput(event.endDate)} disabled={Boolean(form.watch('subEventId'))} {...field('requestedDate')} />
      {vendor.packages.length > 0 && <SelectField label="Package" options={vendor.packages.map(({ name, price }) => ({ value: name, label: `${name}, ${formatMoney(price)}` }))} emptyLabel="Not decided" {...field('package')} />}
      <TextAreaField label="Message" placeholder="Number of guests, style, timings and anything special" {...field('message')} />
      <DialogActions onCancel={onClose}><Button type="submit" isBusy={isBusy}>Send request</Button></DialogActions>
    </form>
  );
};

export const BookingRequestForm = ({ vendor, onClose }: Omit<RequestFormProps, 'events'>) => (
  <QueryView query={useListEventsQuery()}>
    {(allEvents) => {
      const events = allEvents.filter(({ status, permission }) => permission !== 'VIEW' && (status === 'PLANNING' || status === 'IN_PROGRESS'));
      if (events.length > 0) return <RequestForm vendor={vendor} events={events} onClose={onClose} />;
      return <EmptyState title="You have no active event" action={<LinkButton to="/events/new">Create an event</LinkButton>} />;
    }}
  </QueryView>
);
