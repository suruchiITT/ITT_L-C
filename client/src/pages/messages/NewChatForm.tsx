import { useState } from 'react';
import { useListEventsQuery, useListMembersQuery } from '@/api/eventApi';
import { useCreateConversationMutation } from '@/api/messageApi';
import { useCurrentUser } from '@/app/store';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { CheckboxField, SelectField, TextField } from '@/components/ui/Fields';
import { useAction } from '@/hooks/useAction';
import { humanize } from '@/lib/format';

/** One person starts a direct chat; two or more start a named group. */
export const NewChatForm = ({ onCreated, onClose }: { onCreated: (conversationId: string) => void; onClose: () => void }) => {
  const user = useCurrentUser();
  const { data: events = [] } = useListEventsQuery();
  const [eventId, setEventId] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const { data: members = [] } = useListMembersQuery(eventId, { skip: !eventId });
  const [createConversation] = useCreateConversationMutation();
  const { run, isBusy } = useAction();

  const isGroup = participantIds.length > 1;
  const otherMembers = eventId ? members.filter(({ userId }) => userId !== user?.id) : [];
  const changeEvent = (newEventId: string) => {
    setEventId(newEventId);
    setParticipantIds([]);
  };
  const toggleMember = (userId: string, isChosen: boolean) =>
    setParticipantIds(isChosen ? [...participantIds, userId] : participantIds.filter((id) => id !== userId));
  const createChat = async () => {
    const details = { eventId, participantIds, type: isGroup ? ('GROUP' as const) : ('DIRECT' as const), title: isGroup ? title : undefined };
    const conversation = await run(() => createConversation(details).unwrap());
    if (conversation) onCreated(conversation.id);
  };
  return (
    <>
      <div className="space-y-4">
        <SelectField label="Event" options={events.map(({ id, title: name }) => ({ value: id, label: name }))} emptyLabel="Choose an event" value={eventId} onChange={({ target }) => changeEvent(target.value)} />
        <div className="space-y-2">
          {otherMembers.map(({ userId, name, kind }) => (
            <CheckboxField key={userId} label={name} hint={humanize(kind)} checked={participantIds.includes(userId)} onChange={({ target }) => toggleMember(userId, target.checked)} />
          ))}
          {eventId && otherMembers.length === 0 && <p className="text-muted">Nobody else is part of this event yet.</p>}
        </div>
        {isGroup && <TextField label="Group name" value={title} onChange={({ target }) => setTitle(target.value)} />}
      </div>
      <DialogActions onCancel={onClose}>
        <Button disabled={participantIds.length === 0 || (isGroup && !title.trim())} isBusy={isBusy} onClick={() => void createChat()}>Start chat</Button>
      </DialogActions>
    </>
  );
};
