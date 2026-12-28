import { z } from 'zod';
import { useGetSystemConfigQuery, useUpdateSystemConfigMutation } from '@/api/adminApi';
import type { SystemConfig } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ErrorNote, QueryView } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { commaList, wholeNumber } from '@/lib/schemas';

const configSchema = z.object({
  budgetAlertThresholds: commaList
    .transform((parts) => parts.map(Number))
    .refine((values) => values.length > 0 && values.every((value) => Number.isInteger(value) && value >= 1 && value <= 200), 'Use whole numbers from 1 to 200, separated by commas'),
  duplicateExpenseWindowHours: wholeNumber(0, 720),
  paymentReminderDays: wholeNumber(0, 60),
  taskReminderDays: wholeNumber(0, 60),
  rsvpReminderDays: wholeNumber(0, 60),
});

const ConfigForm = ({ config }: { config: SystemConfig }) => {
  const [updateSystemConfig] = useUpdateSystemConfigMutation();
  const showToast = useToast();
  const { field, submit, submitError, isBusy } = useFormSubmit<SystemConfig>({
    schema: configSchema as never,
    defaultValues: { ...config, budgetAlertThresholds: config.budgetAlertThresholds.join(', ') as never },
    onSubmit: async (values) => {
      await updateSystemConfig(values).unwrap();
      showToast('Settings saved.');
    },
  });
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="Budget alerts at (%)" hint="Used for new events. Separate with commas." {...field('budgetAlertThresholds')} />
      <TextField label="Check for repeated expenses within (hours)" type="number" min={0} {...field('duplicateExpenseWindowHours')} />
      <TextField label="Remind about payments (days before)" type="number" min={0} {...field('paymentReminderDays')} />
      <TextField label="Remind about tasks (days before)" type="number" min={0} {...field('taskReminderDays')} />
      <TextField label="Remind about the RSVP deadline (days before)" type="number" min={0} {...field('rsvpReminderDays')} />
      <Button type="submit" isBusy={isBusy}>Save settings</Button>
    </form>
  );
};

const SystemSettingsPage = () => (
  <>
    <PageHeader title="Platform settings" />
    <Panel className="max-w-xl"><QueryView query={useGetSystemConfigQuery()}>{(config) => <ConfigForm config={config} />}</QueryView></Panel>
  </>
);

export default SystemSettingsPage;
