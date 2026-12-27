import { Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { type FieldErrors, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { useSaveTemplateMutation } from '@/api/adminApi';
import type { EventTemplate } from '@/api/types';
import { Button, IconButton } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { budgetCategories, eventTypes, taskPriorities, toOptions } from '@/lib/options';
import { optionalText, requiredDate, requiredText, wholeNumber } from '@/lib/schemas';

const templateSchema = z.object({
  name: requiredText('Name the template', 100),
  type: z.enum(eventTypes),
  subType: optionalText,
  subEvents: z.array(z.object({ title: requiredText('Name'), dayOffset: wholeNumber(0, 30), startTime: requiredDate('Start'), endTime: requiredDate('End') })),
  checklist: z.array(z.object({ title: requiredText('Task'), daysBefore: wholeNumber(0, 730), priority: z.enum(taskPriorities) })),
  budgetSplits: z
    .array(z.object({ category: z.enum(budgetCategories), percentage: z.coerce.number('Enter a number').min(0).max(100) }))
    .refine((splits) => splits.reduce((total, { percentage }) => total + percentage, 0) <= 100, 'The budget split is above 100%'),
});

type TemplateValues = z.infer<typeof templateSchema>;

const emptyTemplate: TemplateValues = { name: '', type: 'WEDDING', subType: '', subEvents: [], checklist: [], budgetSplits: [] };

/** Only the fields the form edits; ids inside the lists are left out. */
const toFormValues = ({ name, type, subType = '', subEvents, checklist, budgetSplits }: EventTemplate): TemplateValues => ({
  name, type, subType,
  subEvents: subEvents.map(({ title, dayOffset, startTime, endTime }) => ({ title, dayOffset, startTime, endTime })),
  checklist: checklist.map(({ title, daysBefore, priority }) => ({ title, daysBefore, priority })),
  budgetSplits: budgetSplits.map(({ category, percentage }) => ({ category, percentage })),
});

const ListSection = ({ title, addLabel, onAdd, children }: { title: string; addLabel: string; onAdd: () => void; children: ReactNode }) => (
  <details className="rounded-lg border border-line p-4">
    <summary className="font-semibold">{title}</summary>
    <div className="mt-3 space-y-2">
      {children}
      <Button variant="secondary" size="small" icon={<Plus className="size-4" />} onClick={onAdd}>{addLabel}</Button>
    </div>
  </details>
);

const RemoveButton = ({ onClick }: { onClick: () => void }) => <IconButton label="Remove line" icon={<Trash2 className="size-4" />} onClick={onClick} />;

type SectionProps = Pick<ReturnType<typeof useFormSubmit<TemplateValues>>, 'form' | 'field'>;

const CeremonySection = ({ form, field }: SectionProps) => {
  const subEvents = useFieldArray({ control: form.control, name: 'subEvents' });
  return (
    <ListSection title={`Ceremonies (${subEvents.fields.length})`} addLabel="Add ceremony" onAdd={() => subEvents.append({ title: '', dayOffset: 0, startTime: '18:00', endTime: '22:00' })}>
      {subEvents.fields.map(({ id }, index) => (
        <div key={id} className="grid items-start gap-2 sm:grid-cols-[1fr_5rem_8rem_8rem_auto]">
          <TextField label="Ceremony" isLabelHidden placeholder="Ceremony" {...field(`subEvents.${index}.title`)} />
          <TextField label="Days after the first day" isLabelHidden title="Days after the first day" type="number" min={0} {...field(`subEvents.${index}.dayOffset`)} />
          <TextField label="Start" isLabelHidden type="time" {...field(`subEvents.${index}.startTime`)} />
          <TextField label="End" isLabelHidden type="time" {...field(`subEvents.${index}.endTime`)} />
          <RemoveButton onClick={() => subEvents.remove(index)} />
        </div>
      ))}
    </ListSection>
  );
};

const ChecklistSection = ({ form, field }: SectionProps) => {
  const checklist = useFieldArray({ control: form.control, name: 'checklist' });
  return (
    <ListSection title={`Checklist (${checklist.fields.length})`} addLabel="Add task" onAdd={() => checklist.append({ title: '', daysBefore: 30, priority: 'MEDIUM' })}>
      {checklist.fields.map(({ id }, index) => (
        <div key={id} className="grid items-start gap-2 sm:grid-cols-[1fr_6rem_8rem_auto]">
          <TextField label="Task" isLabelHidden placeholder="Task" {...field(`checklist.${index}.title`)} />
          <TextField label="Days before the event" isLabelHidden title="Days before the event" type="number" min={0} {...field(`checklist.${index}.daysBefore`)} />
          <SelectField label="Priority" isLabelHidden options={toOptions(taskPriorities)} {...field(`checklist.${index}.priority`)} />
          <RemoveButton onClick={() => checklist.remove(index)} />
        </div>
      ))}
    </ListSection>
  );
};

const BudgetSection = ({ form, field }: SectionProps) => {
  const budgetSplits = useFieldArray({ control: form.control, name: 'budgetSplits' });
  return (
    <ListSection title={`Budget split in percent (${budgetSplits.fields.length})`} addLabel="Add category" onAdd={() => budgetSplits.append({ category: 'VENUE', percentage: 10 })}>
      {budgetSplits.fields.map(({ id }, index) => (
        <div key={id} className="grid items-start gap-2 sm:grid-cols-[1fr_7rem_auto]">
          <SelectField label="Category" isLabelHidden options={toOptions(budgetCategories)} {...field(`budgetSplits.${index}.category`)} />
          <TextField label="Percent" isLabelHidden type="number" min={0} max={100} {...field(`budgetSplits.${index}.percentage`)} />
          <RemoveButton onClick={() => budgetSplits.remove(index)} />
        </div>
      ))}
    </ListSection>
  );
};

const getSplitError = (errors: FieldErrors<TemplateValues>): string | undefined => errors.budgetSplits?.root?.message ?? errors.budgetSplits?.message;

export const TemplateForm = ({ template, onClose }: { template?: EventTemplate; onClose: () => void }) => {
  const [saveTemplate] = useSaveTemplateMutation();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<TemplateValues>({
    schema: templateSchema,
    defaultValues: template ? toFormValues(template) : emptyTemplate,
    onSubmit: async (details) => {
      await saveTemplate({ templateId: template?.id, details }).unwrap();
      onClose();
    },
  });
  const errorText = submitError ?? getSplitError(form.formState.errors);
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {errorText && <ErrorNote>{errorText}</ErrorNote>}
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Name" {...field('name')} />
        <SelectField label="Event type" options={toOptions(eventTypes)} {...field('type')} />
        <TextField label="Tradition (optional)" placeholder="HINDU" {...field('subType')} />
      </div>
      <CeremonySection form={form} field={field} />
      <ChecklistSection form={form} field={field} />
      <BudgetSection form={form} field={field} />
      <DialogActions onCancel={onClose}><Button type="submit" isBusy={isBusy}>Save template</Button></DialogActions>
    </form>
  );
};
