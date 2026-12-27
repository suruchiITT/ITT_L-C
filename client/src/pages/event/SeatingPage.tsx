import { Pencil, Plus, Trash2 } from 'lucide-react';
import { type DragEvent, type ReactNode, useState } from 'react';
import { z } from 'zod';
import { useListGuestsQuery } from '@/api/guestApi';
import { useAssignSeatMutation, useDeleteTableMutation, useListTablesQuery, useSaveTableMutation } from '@/api/seatingApi';
import type { Guest, SeatingTable } from '@/api/types';
import { Meter } from '@/components/charts/Meter';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog, Dialog, DialogActions } from '@/components/ui/Dialog';
import { EmptyState, ErrorNote, QueryView } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { cn } from '@/lib/cn';
import { countLabel } from '@/lib/format';
import { requiredText, wholeNumber } from '@/lib/schemas';
import { useEventContext } from './EventLayout';

/** The same rule as the server: seats are held for everyone invited until the guest answers. */
const countSeats = ({ rsvpStatus, plusOnes, attendingPlusOnes }: Guest): number => 1 + (rsvpStatus === 'ATTENDING' ? attendingPlusOnes : plusOnes);

type MoveGuest = (guestId: string, tableId: string | null) => void;

interface GuestChipProps {
  guest: Guest;
  tables: SeatingTable[];
  onMove?: MoveGuest;
}

/** Can be dragged with a mouse; the list under the name does the same with a keyboard or on a phone. */
const GuestChip = ({ guest, tables, onMove }: GuestChipProps) => (
  <li
    draggable={Boolean(onMove)} onDragStart={({ dataTransfer }) => dataTransfer.setData('text/plain', guest.id)}
    className={cn('space-y-1.5 rounded-lg border border-line bg-panel px-3 py-2', onMove && 'cursor-grab active:cursor-grabbing')}
  >
    <span className="block">
      <span className="block font-medium break-words">{guest.name}</span>
      <span className="text-sm text-muted">{countLabel(countSeats(guest), 'seat')}{guest.rsvpStatus === 'PENDING' && ', no answer yet'}</span>
    </span>
    {onMove && (
      <SelectField
        label={`Table of ${guest.name}`} isLabelHidden options={tables.map(({ id, name }) => ({ value: id, label: name }))}
        emptyLabel="No table" value={guest.tableId ?? ''} onChange={({ target }) => onMove(guest.id, target.value || null)}
      />
    )}
  </li>
);

/** An area that accepts a dragged guest. */
const DropArea = ({ onDropGuest, children, className }: { onDropGuest?: (guestId: string) => void; children: ReactNode; className?: string }) => {
  const [isOver, setIsOver] = useState(false);
  const handleDrop = (dropEvent: DragEvent) => {
    dropEvent.preventDefault();
    setIsOver(false);
    const guestId = dropEvent.dataTransfer.getData('text/plain');
    if (guestId) onDropGuest?.(guestId);
  };
  const handleDragOver = (dragEvent: DragEvent) => {
    if (!onDropGuest) return;
    dragEvent.preventDefault();
    setIsOver(true);
  };
  return (
    <div className={cn('rounded-xl', isOver && 'outline-3 outline-rani-500', className)} onDragOver={handleDragOver} onDragLeave={() => setIsOver(false)} onDrop={handleDrop}>
      {children}
    </div>
  );
};

const tableSchema = z.object({ name: requiredText('Name the table', 60), capacity: wholeNumber(1, 100) });

const TableForm = ({ eventId, table, onClose }: { eventId: string; table?: SeatingTable; onClose: () => void }) => {
  const [saveTable] = useSaveTableMutation();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: tableSchema,
    defaultValues: { name: table?.name ?? '', capacity: table?.capacity ?? 8 },
    onSubmit: async (details) => {
      await saveTable({ eventId, tableId: table?.id, details }).unwrap();
      onClose();
    },
  });
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="Table name" placeholder="Table 1 or Bride family" {...field('name')} />
      <TextField label="Seats" type="number" min={1} max={100} {...field('capacity')} />
      <DialogActions onCancel={onClose}><Button type="submit" isBusy={isBusy}>Save table</Button></DialogActions>
    </form>
  );
};

interface TableCardProps {
  table: SeatingTable;
  tables: SeatingTable[];
  guests: Guest[];
  onMove?: MoveGuest;
  onEdit: () => void;
  onDelete: () => void;
}

const TableCard = ({ table, tables, guests, onMove, onEdit, onDelete }: TableCardProps) => (
  <DropArea onDropGuest={onMove && ((guestId) => onMove(guestId, table.id))}>
    <Panel className="h-full">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="font-bold">{table.name}</h3>
        {onMove && (
          <span className="flex">
            <IconButton label={`Edit ${table.name}`} icon={<Pencil className="size-4" />} onClick={onEdit} />
            <IconButton label={`Delete ${table.name}`} icon={<Trash2 className="size-4" />} onClick={onDelete} />
          </span>
        )}
      </div>
      <Meter label={`${table.name} seats taken`} percentage={(table.usedSeats / table.capacity) * 100} />
      <p className="mt-1 mb-3 text-sm text-muted">{table.usedSeats} of {table.capacity} seats taken</p>
      <ul className="space-y-2">{guests.map((guest) => <GuestChip key={guest.id} guest={guest} tables={tables} onMove={onMove} />)}</ul>
      {guests.length === 0 && <p className="text-muted">{onMove ? 'Drag guests here.' : 'Empty'}</p>}
    </Panel>
  </DropArea>
);

const DeleteTableDialog = ({ eventId, table, onClose }: { eventId: string; table: SeatingTable; onClose: () => void }) => {
  const [deleteTable] = useDeleteTableMutation();
  const { run, isBusy } = useAction();
  const confirmDelete = async () => {
    await run(() => deleteTable({ eventId, tableId: table.id }).unwrap(), `${table.name} was removed.`);
    onClose();
  };
  return (
    <ConfirmDialog
      title={`Remove ${table.name}?`} description="Its guests go back to the list without a table." confirmLabel="Remove table"
      isOpen isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={onClose}
    />
  );
};

const UnseatedGuests = ({ guests, tables, onMove }: { guests: Guest[]; tables: SeatingTable[]; onMove?: MoveGuest }) => (
  <DropArea onDropGuest={onMove && ((guestId) => onMove(guestId, null))} className="lg:sticky lg:top-4">
    <Panel title={`Without a table (${guests.length})`}>
      <ul className="max-h-[70dvh] space-y-2 overflow-y-auto">{guests.map((guest) => <GuestChip key={guest.id} guest={guest} tables={tables} onMove={onMove} />)}</ul>
      {guests.length === 0 && <p className="text-muted">Everyone has a seat.</p>}
    </Panel>
  </DropArea>
);

const SeatingPlan = ({ tables, guests }: { tables: SeatingTable[]; guests: Guest[] }) => {
  const { event, canEdit } = useEventContext();
  const [formTable, setFormTable] = useState<SeatingTable | 'NEW' | null>(null);
  const [deleting, setDeleting] = useState<SeatingTable | null>(null);
  const [assignSeat] = useAssignSeatMutation();
  const { run } = useAction();
  const comingGuests = guests.filter(({ rsvpStatus }) => rsvpStatus !== 'DECLINED');
  const moveGuest: MoveGuest = (guestId, tableId) => void run(() => assignSeat({ eventId: event.id, guestId, tableId }).unwrap());
  const onMove = canEdit ? moveGuest : undefined;
  const addButton = canEdit && <Button icon={<Plus className="size-5" />} onClick={() => setFormTable('NEW')}>Add table</Button>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">Drag guests to a table, or choose the table under their name.</p>
        {addButton}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <UnseatedGuests guests={comingGuests.filter(({ tableId }) => !tableId)} tables={tables} onMove={onMove} />
        {tables.length === 0 ? (
          <EmptyState title="No tables yet" action={addButton} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {tables.map((table) => (
              <TableCard
                key={table.id} table={table} tables={tables} guests={comingGuests.filter(({ tableId }) => tableId === table.id)}
                onMove={onMove} onEdit={() => setFormTable(table)} onDelete={() => setDeleting(table)}
              />
            ))}
          </div>
        )}
      </div>
      <Dialog title={formTable === 'NEW' ? 'Add table' : 'Edit table'} isOpen={formTable !== null} onClose={() => setFormTable(null)}>
        <TableForm eventId={event.id} table={formTable === 'NEW' ? undefined : (formTable ?? undefined)} onClose={() => setFormTable(null)} />
      </Dialog>
      {deleting && <DeleteTableDialog eventId={event.id} table={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
};

const SeatingPage = () => {
  const { event } = useEventContext();
  const { data: guests = [] } = useListGuestsQuery({ eventId: event.id });
  return <QueryView query={useListTablesQuery(event.id)}>{(tables) => <SeatingPlan tables={tables} guests={guests} />}</QueryView>;
};

export default SeatingPage;
