import { Link2, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDeleteGuestMutation, useGetInvitationLinkMutation, useSaveRsvpMutation } from '@/api/guestApi';
import type { Guest, RsvpStatus } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { SelectField } from '@/components/ui/Fields';
import { TableFrame } from '@/components/ui/Panel';
import { useAction, useToast } from '@/hooks/useAction';
import { humanize } from '@/lib/format';
import { rsvpLabels, rsvpOptions } from '@/lib/options';

const RsvpCell = ({ eventId, guest, canEdit }: { eventId: string; guest: Guest; canEdit: boolean }) => {
  const [saveRsvp] = useSaveRsvpMutation();
  const { run, isBusy } = useAction();
  if (!canEdit) return <StatusBadge status={guest.rsvpStatus} label={rsvpLabels[guest.rsvpStatus]} />;
  const changeAnswer = (status: RsvpStatus) => {
    const { mealPreference, dietaryNotes, attendingPlusOnes: plusOnes } = guest;
    return run(() => saveRsvp({ eventId, guestId: guest.id, answer: { status, mealPreference, dietaryNotes, plusOnes } }).unwrap());
  };
  return (
    <SelectField
      label={`Answer of ${guest.name}`} isLabelHidden className="w-38" options={rsvpOptions} disabled={isBusy}
      value={guest.rsvpStatus} onChange={({ target }) => void changeAnswer(target.value as RsvpStatus)}
    />
  );
};

/** The link logs the guest in, so it is only fetched when the planner asks for it. */
const CopyLinkButton = ({ eventId, guest }: { eventId: string; guest: Guest }) => {
  const [getInvitationLink] = useGetInvitationLinkMutation();
  const { run, isBusy } = useAction();
  const copyLink = () =>
    run(async () => {
      const { path } = await getInvitationLink({ eventId, guestId: guest.id }).unwrap();
      await navigator.clipboard.writeText(window.location.origin + path);
    }, `Invitation link of ${guest.name} copied. Send it to them only.`);
  return <IconButton label={`Copy invitation link of ${guest.name}`} icon={<Link2 className="size-4" />} disabled={isBusy} onClick={() => void copyLink()} />;
};

const describePlusOnes = ({ rsvpStatus, plusOnes, attendingPlusOnes }: Guest): string => {
  if (plusOnes === 0) return 'Nobody';
  return rsvpStatus === 'ATTENDING' ? `${attendingPlusOnes} of ${plusOnes}` : `Up to ${plusOnes}`;
};

interface GuestTableProps {
  eventId: string;
  guests: Guest[];
  canEdit: boolean;
  onEdit: (guest: Guest) => void;
}

const GuestRow = ({ eventId, guest, canEdit, onEdit, onDelete }: Omit<GuestTableProps, 'guests'> & { guest: Guest; onDelete: () => void }) => (
  <tr>
    <td>
      <span className="font-medium">{guest.name}</span>
      <span className="block text-sm text-muted">{guest.email || guest.phone || 'No contact details'}</span>
    </td>
    <td>{humanize(guest.side)}<span className="block text-sm text-muted">{guest.group}</span></td>
    <td><RsvpCell eventId={eventId} guest={guest} canEdit={canEdit} /></td>
    <td className="tabular whitespace-nowrap">{describePlusOnes(guest)}</td>
    <td>{guest.mealPreference ? humanize(guest.mealPreference) : <span className="text-muted">Not chosen</span>}</td>
    <td>{guest.invitationSentAt ? 'Sent' : <span className="text-muted">Not sent</span>}</td>
    <td>
      {canEdit && (
        <div className="flex justify-end">
          <CopyLinkButton eventId={eventId} guest={guest} />
          <IconButton label={`Edit ${guest.name}`} icon={<Pencil className="size-4" />} onClick={() => onEdit(guest)} />
          <IconButton label={`Remove ${guest.name}`} icon={<Trash2 className="size-4" />} onClick={onDelete} />
        </div>
      )}
    </td>
  </tr>
);

export const GuestTable = ({ guests, ...rowProps }: GuestTableProps) => {
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [deleteGuest] = useDeleteGuestMutation();
  const { run, isBusy } = useAction();
  const showToast = useToast();
  const confirmDelete = async () => {
    if (deleting && (await run(() => deleteGuest({ eventId: rowProps.eventId, guestId: deleting.id }).unwrap()))) showToast(`${deleting.name} was removed.`);
    setDeleting(null);
  };
  return (
    <>
      <TableFrame label="Guests">
        <thead>
          <tr>
            <th scope="col">Guest</th><th scope="col">Side and group</th><th scope="col">Answer</th><th scope="col">Bringing</th>
            <th scope="col">Meal</th><th scope="col">Invitation</th><th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>{guests.map((guest) => <GuestRow key={guest.id} guest={guest} {...rowProps} onDelete={() => setDeleting(guest)} />)}</tbody>
      </TableFrame>
      <ConfirmDialog
        title={`Remove ${deleting?.name}?`} description="Their answer and seat are removed, and their invitation link stops working." confirmLabel="Remove guest"
        isOpen={deleting !== null} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}
      />
    </>
  );
};
