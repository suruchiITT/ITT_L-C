import { Megaphone, Plus } from 'lucide-react';
import { useState } from 'react';
import { type GuestFilters, type ImportResult, useGetRsvpSummaryQuery, useImportGuestsMutation, useListGuestsQuery } from '@/api/guestApi';
import type { Guest, RsvpSummary } from '@/api/types';
import { RsvpBar } from '@/components/charts/RsvpBar';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { FilePicker } from '@/components/ui/FileUpload';
import { Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { countLabel, humanize } from '@/lib/format';
import { guestSides, rsvpOptions, toOptions } from '@/lib/options';
import { useEventContext } from './EventLayout';
import { GuestForm } from './GuestForm';
import { GuestTable } from './GuestTable';
import { GuestUpdateForm } from './GuestUpdateForm';

const SummaryPanel = ({ summary }: { summary: RsvpSummary }) => (
  <Panel className="mb-5">
    <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <p className="text-sm text-muted">People to cater for</p>
        <p className="text-3xl font-bold">{summary.expectedHeadcount}</p>
        <p className="text-sm text-muted">{summary.attending} guests and {summary.plusOnes} they bring along</p>
      </div>
      <div>
        <p className="mb-2 text-sm text-muted">{countLabel(summary.totalInvited, 'invitation')}, {summary.responseRate}% answered</p>
        <RsvpBar {...summary} />
      </div>
      <div>
        <p className="text-sm text-muted">Meals</p>
        <ul>
          {Object.entries(summary.mealPreferences).map(([meal, count]) => <li key={meal}><span className="font-semibold">{count}</span> {humanize(meal).toLowerCase()}</li>)}
        </ul>
      </div>
    </div>
    {summary.dietaryNotes.length > 0 && (
      <p className="mt-4 border-t border-line pt-3 text-sm">
        <span className="font-semibold">Food notes: </span>
        {summary.dietaryNotes.map(({ name, dietaryNotes }) => `${name} (${dietaryNotes})`).join(', ')}
      </p>
    )}
  </Panel>
);

const FilterRow = ({ filters, onChange }: { filters: GuestFilters; onChange: (filters: GuestFilters) => void }) => (
  <div className="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
    <TextField label="Search guests" isLabelHidden type="search" placeholder="Search by name, email or phone" value={filters.search ?? ''} onChange={({ target }) => onChange({ ...filters, search: target.value })} />
    <SelectField label="Side" isLabelHidden options={toOptions(guestSides)} emptyLabel="Every side" value={filters.side ?? ''} onChange={({ target }) => onChange({ ...filters, side: target.value })} />
    <SelectField label="Answer" isLabelHidden options={rsvpOptions} emptyLabel="Every answer" value={filters.rsvpStatus ?? ''} onChange={({ target }) => onChange({ ...filters, rsvpStatus: target.value })} />
  </div>
);

const ImportReport = ({ result }: { result: ImportResult }) => (
  <>
    <p>{countLabel(result.importedCount, 'guest was', 'guests were')} added.</p>
    {result.skippedRows.length > 0 && (
      <>
        <p className="mt-3 font-semibold">{countLabel(result.skippedRows.length, 'row was', 'rows were')} skipped:</p>
        <ul className="mt-1 list-disc pl-5">{result.skippedRows.map(({ rowNumber, reason }) => <li key={rowNumber}>Row {rowNumber}: {reason}</li>)}</ul>
      </>
    )}
  </>
);

const GuestsPage = () => {
  const { event, canEdit } = useEventContext();
  const [filters, setFilters] = useState<GuestFilters>({});
  const [formGuest, setFormGuest] = useState<Guest | 'NEW' | null>(null);
  const [isUpdateOpen, setIsUpdateOpen] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importGuests] = useImportGuestsMutation();
  const { run, isBusy } = useAction();
  const { data: summary } = useGetRsvpSummaryQuery(event.id);
  const guestsQuery = useListGuestsQuery({ eventId: event.id, ...useDebouncedValue(filters) });
  const handleImport = async (file: File) => setImportResult((await run(() => importGuests({ eventId: event.id, file }).unwrap())) ?? null);
  return (
    <>
      {canEdit && (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <FilePicker label="Import CSV or Excel" accept=".csv,.xlsx" size="medium" isBusy={isBusy} onPick={(file) => void handleImport(file)} />
          <Button variant="secondary" icon={<Megaphone className="size-4" />} onClick={() => setIsUpdateOpen(true)}>Send an update</Button>
          <Button icon={<Plus className="size-5" />} onClick={() => setFormGuest('NEW')}>Add guest</Button>
        </div>
      )}
      {summary && summary.totalInvited > 0 && <SummaryPanel summary={summary} />}
      <FilterRow filters={filters} onChange={setFilters} />
      <QueryView query={guestsQuery}>
        {(guests) =>
          guests.length === 0 ? (
            <EmptyState title="No guests found">Add guests one by one, or import a file with the columns name, email, phone, side, group and plus ones.</EmptyState>
          ) : (
            <GuestTable eventId={event.id} guests={guests} canEdit={canEdit} onEdit={setFormGuest} />
          )
        }
      </QueryView>
      <Dialog title={formGuest === 'NEW' ? 'Add guest' : 'Edit guest'} isOpen={formGuest !== null} onClose={() => setFormGuest(null)}>
        <GuestForm eventId={event.id} guest={formGuest === 'NEW' ? undefined : (formGuest ?? undefined)} onClose={() => setFormGuest(null)} />
      </Dialog>
      <Dialog title="Send an update" description="Guests see it on their invitation page and by email." isOpen={isUpdateOpen} onClose={() => setIsUpdateOpen(false)}>
        <GuestUpdateForm eventId={event.id} onClose={() => setIsUpdateOpen(false)} />
      </Dialog>
      <Dialog title="Import finished" isOpen={importResult !== null} onClose={() => setImportResult(null)}>
        {importResult && <ImportReport result={importResult} />}
      </Dialog>
    </>
  );
};

export default GuestsPage;
