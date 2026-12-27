import { Trash2 } from 'lucide-react';
import { z } from 'zod';
import { useDeleteScheduleItemMutation, useSaveScheduleItemMutation } from '@/api/eventApi';
import type { ScheduleItem, ScheduleStatus, SubEvent } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Fields';
import { useAction } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { optionalText, requiredDate, requiredText } from '@/lib/schemas';

const nextStep: Record<ScheduleStatus, { status: ScheduleStatus; label: string }> = {
  PENDING: { status: 'IN_PROGRESS', label: 'Start' },
  IN_PROGRESS: { status: 'DONE', label: 'Finish' },
  DONE: { status: 'PENDING', label: 'Reopen' },
};

const itemSchema = z.object({
  startTime: requiredDate('Time'),
  title: requiredText('What happens?', 150),
  responsiblePerson: optionalText,
});

const AddItemForm = ({ eventId, subEvent }: { eventId: string; subEvent: SubEvent }) => {
  const [saveScheduleItem] = useSaveScheduleItemMutation();
  const defaultValues = { startTime: subEvent.startTime, title: '', responsiblePerson: '' };
  const { form, field, submit, isBusy } = useFormSubmit({
    schema: itemSchema,
    defaultValues,
    onSubmit: async (values) => {
      await saveScheduleItem({ eventId, subEventId: subEvent.id, details: { ...values, status: 'PENDING' } }).unwrap();
      form.reset({ ...defaultValues, startTime: values.startTime });
    },
  });
  return (
    <form className="mt-3 grid grid-cols-[8rem_minmax(0,1fr)] items-start gap-2" noValidate onSubmit={submit}>
      <TextField label="Time" isLabelHidden type="time" {...field('startTime')} />
      <TextField label="What happens" isLabelHidden placeholder="What happens" {...field('title')} />
      <div className="col-span-2 flex items-start gap-2">
        <TextField label="Who is responsible" isLabelHidden placeholder="Who is responsible" className="flex-1" {...field('responsiblePerson')} />
        <Button type="submit" variant="secondary" isBusy={isBusy}>Add</Button>
      </div>
    </form>
  );
};

interface ScheduleItemsProps {
  eventId: string;
  subEvent: SubEvent;
  canEdit: boolean;
  /** On the day itself the list shows progress buttons instead of editing tools. */
  isLive?: boolean;
}

export const ScheduleItems = ({ eventId, subEvent, canEdit, isLive }: ScheduleItemsProps) => {
  const [saveScheduleItem] = useSaveScheduleItemMutation();
  const [deleteScheduleItem] = useDeleteScheduleItemMutation();
  const { run, isBusy } = useAction();
  const items = [...subEvent.scheduleItems].sort((first, second) => first.startTime.localeCompare(second.startTime));
  const moveOn = ({ id, ...details }: ScheduleItem) =>
    run(() => saveScheduleItem({ eventId, subEventId: subEvent.id, itemId: id, details: { ...details, status: nextStep[details.status].status } }).unwrap());
  return (
    <div className="mt-4">
      <ol className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className={cn('flex items-center gap-3 py-2', item.status === 'IN_PROGRESS' && '-mx-2 rounded-lg bg-marigold-100 px-2')}>
            <span className="tabular w-20 shrink-0 text-sm font-semibold text-rani-700">{formatTime(item.startTime)}</span>
            <span className="min-w-0 flex-1">
              <span className={cn('block', item.status === 'DONE' && 'text-muted line-through')}>{item.title}</span>
              {item.responsiblePerson && <span className="text-sm text-muted">{item.responsiblePerson}</span>}
            </span>
            {(isLive || item.status !== 'PENDING') && <StatusBadge status={item.status} />}
            {isLive && canEdit && (
              <Button size="small" variant="secondary" disabled={isBusy} onClick={() => void moveOn(item)}>{nextStep[item.status].label}</Button>
            )}
            {!isLive && canEdit && (
              <IconButton
                label={`Remove ${item.title}`} icon={<Trash2 className="size-4" />} disabled={isBusy}
                onClick={() => void run(() => deleteScheduleItem({ eventId, subEventId: subEvent.id, itemId: item.id }).unwrap())}
              />
            )}
          </li>
        ))}
      </ol>
      {canEdit && !isLive && <AddItemForm eventId={eventId} subEvent={subEvent} />}
    </div>
  );
};
