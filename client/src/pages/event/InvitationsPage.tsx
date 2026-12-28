import { Mail } from 'lucide-react';
import { useState } from 'react';
import { useGetInvitationQuery, useListGuestsQuery, useSaveInvitationMutation, useSendInvitationsMutation } from '@/api/guestApi';
import type { EventSummary, InvitationDesign, InvitationTemplate } from '@/api/types';
import { InvitationCard } from '@/components/InvitationCard';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { QueryView } from '@/components/ui/Feedback';
import { TextAreaField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { countLabel, formatDayRange } from '@/lib/format';
import { useEventContext } from './EventLayout';

/** The server fills these in for each guest; the preview uses an example name. */
const fillPreview = (text: string, { title, venue, startDate, endDate }: EventSummary): string => {
  const values: Record<string, string> = { guestName: 'Meera', eventTitle: title, venue, eventDate: formatDayRange(startDate, endDate) };
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (token, name: string) => values[name] ?? token);
};

const TemplatePicker = ({ templates, selectedKey, onPick }: { templates: InvitationTemplate[]; selectedKey: string; onPick: (template: InvitationTemplate) => void }) => (
  <fieldset>
    <legend className="mb-1 text-sm font-semibold">Style</legend>
    <div className="flex flex-wrap gap-2">
      {templates.map((template) => (
        <button
          key={template.templateKey} type="button" aria-pressed={template.templateKey === selectedKey} onClick={() => onPick(template)}
          className={cn('flex items-center gap-2 rounded-lg border px-3 py-1.5 font-semibold', template.templateKey === selectedKey ? 'border-rani-600 bg-rani-50' : 'border-line')}
        >
          <span className="size-4 rounded-full" style={{ backgroundColor: template.accentColor }} aria-hidden />
          {template.name}
        </button>
      ))}
    </div>
  </fieldset>
);

const SendPanel = ({ eventId }: { eventId: string }) => {
  const { data: guests = [] } = useListGuestsQuery({ eventId });
  const [sendInvitations] = useSendInvitationsMutation();
  const [isConfirming, setIsConfirming] = useState(false);
  const { run, isBusy } = useAction();
  const waitingCount = guests.filter(({ email, invitationSentAt }) => email && !invitationSentAt).length;
  const withoutEmailCount = guests.filter(({ email }) => !email).length;
  const send = async () => {
    await run(() => sendInvitations({ eventId }).unwrap(), 'Invitations are on their way.');
    setIsConfirming(false);
  };
  return (
    <Panel title="Send" className="mt-5">
      <p>{waitingCount === 0 ? 'Everyone with an email address has been invited.' : `${countLabel(waitingCount, 'guest has', 'guests have')} not been invited yet.`}</p>
      {withoutEmailCount > 0 && <p className="mt-1 text-muted">{countLabel(withoutEmailCount, 'guest has', 'guests have')} no email. Copy their private link from the guest list and send it by phone.</p>}
      <Button className="mt-4" icon={<Mail className="size-5" />} disabled={waitingCount === 0} onClick={() => setIsConfirming(true)}>Send invitations</Button>
      <ConfirmDialog
        title={`Email ${countLabel(waitingCount, 'guest')}?`} description="Each guest receives a personal link to answer. Save your design first." confirmLabel="Send now"
        isOpen={isConfirming} isBusy={isBusy} onConfirm={() => void send()} onClose={() => setIsConfirming(false)}
      />
    </Panel>
  );
};

const InvitationEditor = ({ savedDesign, templates }: { savedDesign: InvitationDesign; templates: InvitationTemplate[] }) => {
  const { event, canEdit } = useEventContext();
  const [design, setDesign] = useState(savedDesign);
  const [saveInvitation] = useSaveInvitationMutation();
  const { run, isBusy } = useAction();
  const accentColor = templates.find(({ templateKey }) => templateKey === design.templateKey)?.accentColor;
  const pickTemplate = ({ templateKey, subject, heading, message }: InvitationTemplate) => setDesign({ templateKey, subject, heading, message });
  const isIncomplete = !design.subject.trim() || !design.heading.trim() || !design.message.trim();
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div>
        <Panel title="Design">
          <fieldset disabled={!canEdit} className="space-y-4">
            <TemplatePicker templates={templates} selectedKey={design.templateKey} onPick={pickTemplate} />
            <TextField label="Email subject" value={design.subject} onChange={({ target }) => setDesign({ ...design, subject: target.value })} />
            <TextField label="Heading" value={design.heading} onChange={({ target }) => setDesign({ ...design, heading: target.value })} />
            <TextAreaField
              label="Message" rows={9} value={design.message} onChange={({ target }) => setDesign({ ...design, message: target.value })}
              hint="{{guestName}}, {{eventTitle}}, {{eventDate}} and {{venue}} are filled in for each guest."
            />
            {canEdit && <Button isBusy={isBusy} disabled={isIncomplete} onClick={() => void run(() => saveInvitation({ eventId: event.id, design }).unwrap(), 'Invitation saved.')}>Save design</Button>}
          </fieldset>
        </Panel>
        {canEdit && <SendPanel eventId={event.id} />}
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Preview</p>
        <InvitationCard heading={fillPreview(design.heading, event)} message={fillPreview(design.message, event)} accentColor={accentColor} />
      </div>
    </div>
  );
};

const InvitationsPage = () => {
  const { event } = useEventContext();
  return (
    <QueryView query={useGetInvitationQuery(event.id)}>
      {({ design, templates }) => <InvitationEditor savedDesign={design} templates={templates} />}
    </QueryView>
  );
};

export default InvitationsPage;
