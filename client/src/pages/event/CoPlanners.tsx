import { UserMinus } from 'lucide-react';
import { z } from 'zod';
import { useListMembersQuery, useRemoveCollaboratorMutation, useSaveCollaboratorMutation } from '@/api/eventApi';
import type { EventPermission } from '@/api/types';
import { Avatar } from '@/components/Avatar';
import { Button, IconButton } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction, useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { eventPermissions } from '@/lib/options';
import { emailText } from '@/lib/schemas';

const permissionLabels: Record<EventPermission, string> = { VIEW: 'Can look', EDIT: 'Can edit', ADMIN: 'Can manage' };
const permissionOptions = eventPermissions.map((value) => ({ value, label: permissionLabels[value] }));
const inviteSchema = z.object({ email: emailText, permission: z.enum(eventPermissions) });

const InviteForm = ({ eventId }: { eventId: string }) => {
  const [saveCollaborator] = useSaveCollaboratorMutation();
  const showToast = useToast();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<z.infer<typeof inviteSchema>>({
    schema: inviteSchema,
    defaultValues: { email: '', permission: 'EDIT' },
    onSubmit: async (values) => {
      await saveCollaborator({ eventId, ...values }).unwrap();
      showToast('Co-planner added.');
      form.reset();
    },
  });
  return (
    <form className="mt-4 space-y-3 border-t border-line pt-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="Add by email" type="email" hint="They need a planner account first." {...field('email')} />
      <div className="flex items-end gap-3">
        <SelectField label="Access" className="flex-1" options={permissionOptions} {...field('permission')} />
        <Button type="submit" isBusy={isBusy}>Add</Button>
      </div>
    </form>
  );
};

export const CoPlanners = ({ eventId, canManage }: { eventId: string; canManage: boolean }) => {
  const { data: members = [] } = useListMembersQuery(eventId);
  const [removeCollaborator] = useRemoveCollaboratorMutation();
  const { run, isBusy } = useAction();
  return (
    <Panel title="Planning team">
      <ul className="space-y-2">
        {members.filter(({ kind }) => kind !== 'VENDOR').map(({ userId, name, email, avatarUrl, kind, permission = 'VIEW' }) => (
          <li key={userId} className="flex items-center justify-between gap-3">
            <Avatar name={name} url={avatarUrl} />
            <span className="min-w-0 flex-1"><span className="block font-medium">{name}</span><span className="block truncate text-sm text-muted">{email}</span></span>
            <span className="flex items-center gap-1 text-sm whitespace-nowrap text-muted">
              {kind === 'OWNER' ? 'Owner' : permissionLabels[permission]}
              {canManage && kind === 'CO_PLANNER' && (
                <IconButton label={`Remove ${name}`} icon={<UserMinus className="size-4" />} disabled={isBusy} onClick={() => void run(() => removeCollaborator({ eventId, userId }).unwrap(), `${name} was removed.`)} />
              )}
            </span>
          </li>
        ))}
      </ul>
      {canManage && <InviteForm eventId={eventId} />}
    </Panel>
  );
};
