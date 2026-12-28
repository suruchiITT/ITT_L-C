import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDeleteExpenseMutation, useListExpensesQuery } from '@/api/planningApi';
import type { Expense } from '@/api/types';
import { IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { TableFrame } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { formatDay, formatMoney, humanize } from '@/lib/format';

const ExpenseRow = ({ expense, onDelete }: { expense: Expense; onDelete?: () => void }) => (
  <tr>
    <td className="whitespace-nowrap text-muted">{formatDay(expense.date)}</td>
    <td>
      <span className="font-medium">{expense.title}</span>
      {expense.receipt && <a href={expense.receipt} target="_blank" rel="noreferrer" className="ml-2 text-sm font-semibold text-rani-700 hover:underline">Receipt</a>}
      {/* Booking payments already have the vendor in their title. */}
      {expense.vendor && !expense.bookingId && <span className="block text-sm text-muted">{expense.vendor.businessName}</span>}
    </td>
    <td>{humanize(expense.category)}</td>
    <td>{humanize(expense.paymentMethod)}</td>
    <td className="tabular text-right font-semibold">{formatMoney(expense.amount)}</td>
    <td className="w-12 text-right">
      {expense.bookingId ? (
        <Link to={`/bookings/${expense.bookingId}`} className="text-sm font-semibold text-rani-700 hover:underline">Booking</Link>
      ) : (
        onDelete && <IconButton label={`Delete ${expense.title}`} icon={<Trash2 className="size-4" />} onClick={onDelete} />
      )}
    </td>
  </tr>
);

export const ExpenseTable = ({ eventId, canEdit }: { eventId: string; canEdit: boolean }) => {
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [deleteExpense] = useDeleteExpenseMutation();
  const { run, isBusy } = useAction();
  const confirmDelete = async () => {
    if (deleting) await run(() => deleteExpense({ eventId, expenseId: deleting.id }).unwrap(), 'Expense deleted.');
    setDeleting(null);
  };
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">Expenses</h2>
      <QueryView query={useListExpensesQuery(eventId)}>
        {(expenses) =>
          expenses.length === 0 ? (
            <EmptyState title="No expenses yet">Vendor payments appear here on their own. Add everything else yourself.</EmptyState>
          ) : (
            <TableFrame label="Expenses">
              <thead>
                <tr>
                  <th scope="col">Date</th><th scope="col">Paid for</th><th scope="col">Category</th><th scope="col">Method</th>
                  <th scope="col" className="text-right">Amount</th><th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} onDelete={canEdit ? () => setDeleting(expense) : undefined} />)}
              </tbody>
            </TableFrame>
          )
        }
      </QueryView>
      <ConfirmDialog
        title="Delete this expense?" description={`${deleting?.title}, ${formatMoney(deleting?.amount ?? 0)}. The budget totals are updated.`}
        confirmLabel="Delete" isOpen={deleting !== null} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}
      />
    </section>
  );
};
