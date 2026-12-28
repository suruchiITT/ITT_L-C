import type { UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useListTemplatesQuery } from '@/api/adminApi';
import { useCreateEventMutation } from '@/api/eventApi';
import type { EventTemplate } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { countLabel, humanize, todayInput } from '@/lib/format';
import { eventTypes, toOptions } from '@/lib/options';
import { moneyAmount, optionalText, requiredDate, requiredText, wholeNumber } from '@/lib/schemas';

const eventSchema = z
  .object({
    title: requiredText('Give the event a name', 150),
    type: z.enum(eventTypes),
    subType: optionalText,
    startDate: requiredDate('Choose the first day'),
    endDate: requiredDate('Choose the last day'),
    rsvpDeadline: optionalText,
    venue: requiredText('Enter the venue or city'),
    totalBudget: moneyAmount,
    guestCountEstimate: wholeNumber(0, 100_000),
    description: optionalText,
    includeTemplateSubEvents: z.boolean(),
  })
  .refine(({ startDate, endDate }) => endDate >= startDate, { message: 'The last day cannot be before the first day', path: ['endDate'] })
  .refine(({ rsvpDeadline, startDate }) => !rsvpDeadline || rsvpDeadline < startDate, { message: 'Choose a day before the event starts', path: ['rsvpDeadline'] });

type EventForm = z.infer<typeof eventSchema>;

const defaultValues = {
  title: '', type: 'WEDDING' as const, subType: 'HINDU', startDate: '', endDate: '', rsvpDeadline: '', venue: '',
  totalBudget: 0, guestCountEstimate: 0, description: '', includeTemplateSubEvents: true,
};

const TemplatePreview = ({ template }: { template?: EventTemplate }) => (
  <Panel title="What we prepare for you" className="lg:sticky lg:top-6">
    {template ? (
      <ul className="space-y-2">
        <li>{countLabel(template.checklist.length, 'task')} with due dates</li>
        <li>A budget split over {countLabel(template.budgetSplits.length, 'category', 'categories')}</li>
        {template.subEvents.length > 0 && <li>{template.subEvents.map(({ title }) => title).join(', ')}</li>}
      </ul>
    ) : (
      <p className="text-muted">You start with an empty plan and add everything yourself.</p>
    )}
    <p className="mt-3 text-sm text-muted">You can change all of it later.</p>
  </Panel>
);

const useChosenTemplate = (form: UseFormReturn<EventForm>) => {
  const { data: templates = [] } = useListTemplatesQuery();
  const [type, subType] = form.watch(['type', 'subType']);
  const templatesOfType = templates.filter((template) => template.type === type);
  const chosenTemplate = templatesOfType.find((template) => (template.subType ?? '') === (subType ?? '')) ?? templatesOfType[0];
  const subTypes = templatesOfType.flatMap((template) => template.subType ?? []);
  return { chosenTemplate, subTypes };
};

const NewEventPage = () => {
  const [createEvent] = useCreateEventMutation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<EventForm>({
    schema: eventSchema,
    defaultValues,
    onSubmit: async (values) => {
      const event = await createEvent(values).unwrap();
      showToast('Your event is ready.');
      navigate(`/events/${event.id}`);
    },
  });
  const { chosenTemplate, subTypes } = useChosenTemplate(form);
  return (
    <>
      <PageHeader title="New event" description="The basics are enough to start." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <form className="grid gap-4 rounded-xl border border-line bg-panel p-5 sm:grid-cols-2" noValidate onSubmit={submit}>
          {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
          <TextField label="Event name" className="sm:col-span-2" placeholder="Priya & Karan Wedding" {...field('title')} />
          <SelectField label="Type" options={toOptions(eventTypes)} {...field('type')} />
          {subTypes.length > 0 && <SelectField label="Tradition or style" options={subTypes.map((value) => ({ value, label: humanize(value) }))} {...field('subType')} />}
          <TextField label="First day" type="date" min={todayInput()} className="sm:col-start-1" {...field('startDate')} />
          <TextField label="Last day" type="date" min={form.watch('startDate') || todayInput()} {...field('endDate')} />
          <TextField label="Venue or city" className="sm:col-span-2" {...field('venue')} />
          <TextField label="Total budget (₹)" type="number" min={0} {...field('totalBudget')} />
          <TextField label="Guests expected" type="number" min={0} {...field('guestCountEstimate')} />
          <TextField label="RSVP deadline (optional)" type="date" min={todayInput()} {...field('rsvpDeadline')} />
          <TextAreaField label="Description (optional)" className="sm:col-span-2" hint="Shown on the page you can share with guests." {...field('description')} />
          {Boolean(chosenTemplate?.subEvents.length) && (
            <CheckboxField label="Add the usual ceremonies" hint="Dates and times follow the first day." className="sm:col-span-2" {...form.register('includeTemplateSubEvents')} />
          )}
          <Button type="submit" className="sm:col-span-2 sm:justify-self-end" isBusy={isBusy}>
            Create event
          </Button>
        </form>
        <TemplatePreview template={chosenTemplate} />
      </div>
    </>
  );
};

export default NewEventPage;
