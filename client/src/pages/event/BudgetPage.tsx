import { Download, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useDownloadBudgetMutation, useGetBudgetQuery } from '@/api/planningApi';
import type { BudgetCategorySummary, BudgetSummary } from '@/api/types';
import { PaymentRow } from '@/components/BookingRow';
import { Meter } from '@/components/charts/Meter';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { Panel, StatTile, TableFrame } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { formatMoney, formatShortMoney, humanize } from '@/lib/format';
import { cn } from '@/lib/cn';
import { BudgetForm } from './BudgetForm';
import { useEventContext } from './EventLayout';
import { ExpenseForm } from './ExpenseForm';
import { ExpenseTable } from './ExpenseTable';

const CategoryRow = ({ category, allocated, spent, committed, utilizationPercentage }: BudgetCategorySummary) => {
  const left = allocated - spent - committed;
  return (
    <tr>
      <th scope="row" className="!text-base !text-ink">{humanize(category)}</th>
      <td className="min-w-32"><Meter label={`${humanize(category)} used`} percentage={utilizationPercentage} /></td>
      <td className="tabular text-right">{formatMoney(allocated)}</td>
      <td className="tabular text-right">{formatMoney(spent)}</td>
      <td className="tabular text-right">{formatMoney(committed)}</td>
      <td className={cn('tabular text-right font-semibold', left < 0 && 'text-danger-600')}>{left < 0 ? `Over by ${formatMoney(-left)}` : formatMoney(left)}</td>
    </tr>
  );
};

const CategoryTable = ({ categories }: { categories: BudgetCategorySummary[] }) => (
  <TableFrame label="Budget by category">
    <thead>
      <tr>
        <th scope="col">Category</th><th scope="col">Spent so far</th>
        <th scope="col" className="text-right">Planned</th><th scope="col" className="text-right">Spent</th>
        <th scope="col" className="text-right">Promised</th><th scope="col" className="text-right">Left</th>
      </tr>
    </thead>
    <tbody>{categories.map((item) => <CategoryRow key={item.category} {...item} />)}</tbody>
  </TableFrame>
);

const BudgetTiles = ({ budget }: { budget: BudgetSummary }) => (
  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <StatTile label="Total budget" value={formatShortMoney(budget.totalBudget)} note={`${formatShortMoney(budget.totalAllocated)} split into categories`} />
    <StatTile label="Spent" value={formatShortMoney(budget.totalSpent)} note={`${budget.utilizationPercentage}% of the budget`} />
    <StatTile label="Promised to vendors" value={formatShortMoney(budget.totalCommitted)} note="Agreed, not paid yet" />
    <StatTile label="Free to plan" value={formatShortMoney(budget.remaining - budget.totalCommitted)} note="After promised payments" />
  </div>
);

/** The file needs the access token, so it is fetched first and then saved through a temporary link. */
const useBudgetDownload = (eventId: string) => {
  const [downloadBudget] = useDownloadBudgetMutation();
  const { run, isBusy } = useAction();
  const download = async (format: 'pdf' | 'csv') => {
    const fileUrl = await run(() => downloadBudget({ eventId, format }).unwrap());
    if (!fileUrl) return;
    const link = Object.assign(document.createElement('a'), { href: fileUrl, download: `budget-report.${format}` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
  };
  return { download, isBusy };
};

const BudgetPage = () => {
  const { event, canEdit } = useEventContext();
  const [openDialog, setOpenDialog] = useState<'BUDGET' | 'EXPENSE' | null>(null);
  const { download, isBusy } = useBudgetDownload(event.id);
  const closeDialog = () => setOpenDialog(null);
  return (
    <QueryView query={useGetBudgetQuery(event.id)}>
      {(budget) => (
        <div className="space-y-5">
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" icon={<Download className="size-4" />} disabled={isBusy} onClick={() => void download('pdf')}>PDF report</Button>
            <Button variant="ghost" icon={<Download className="size-4" />} disabled={isBusy} onClick={() => void download('csv')}>CSV</Button>
            {canEdit && <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setOpenDialog('BUDGET')}>Edit budget</Button>}
            {canEdit && <Button icon={<Plus className="size-5" />} onClick={() => setOpenDialog('EXPENSE')}>Add expense</Button>}
          </div>
          <BudgetTiles budget={budget} />
          {budget.categories.length === 0 ? (
            <EmptyState title="No categories yet">Set a total and split it, so you can see where the money goes.</EmptyState>
          ) : (
            <CategoryTable categories={budget.categories} />
          )}
          <Panel title="Payments still to make">
            {budget.pendingPayments.length === 0 && <p className="text-muted">No payments are due.</p>}
            <ul className="divide-y divide-line">{budget.pendingPayments.map((payment) => <PaymentRow key={payment.milestoneId} payment={payment} />)}</ul>
          </Panel>
          <ExpenseTable eventId={event.id} canEdit={canEdit} />
          <Dialog title="Edit budget" isOpen={openDialog === 'BUDGET'} isWide onClose={closeDialog}>
            <BudgetForm eventId={event.id} budget={budget} onClose={closeDialog} />
          </Dialog>
          <Dialog title="Add expense" isOpen={openDialog === 'EXPENSE'} onClose={closeDialog}>
            <ExpenseForm eventId={event.id} onClose={closeDialog} />
          </Dialog>
        </div>
      )}
    </QueryView>
  );
};

export default BudgetPage;
