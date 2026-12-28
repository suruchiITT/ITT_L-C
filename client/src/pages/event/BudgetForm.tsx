import { useState } from 'react';
import { type Allocation, useLazySuggestBudgetQuery, useSaveBudgetMutation } from '@/api/planningApi';
import type { BudgetSummary } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { useAction } from '@/hooks/useAction';
import { formatMoney, humanize } from '@/lib/format';
import { budgetCategories } from '@/lib/options';

type Amounts = Record<string, string>;

const toAmounts = (allocations: Allocation[]): Amounts =>
  Object.fromEntries(allocations.map(({ category, amount }) => [category, String(Math.round(amount))]));

const toAllocations = (amounts: Amounts): Allocation[] =>
  budgetCategories.map((category) => ({ category, amount: Number(amounts[category] || 0) })).filter(({ amount }) => amount > 0);

interface BudgetFormProps {
  eventId: string;
  budget: BudgetSummary;
  onClose: () => void;
}

export const BudgetForm = ({ eventId, budget, onClose }: BudgetFormProps) => {
  const [total, setTotal] = useState(String(budget.totalBudget));
  const [amounts, setAmounts] = useState(() => toAmounts(budget.categories.map(({ category, allocated }) => ({ category, amount: allocated }))));
  const [loadSuggestion] = useLazySuggestBudgetQuery();
  const [saveBudget] = useSaveBudgetMutation();
  const { run, isBusy } = useAction();

  const totalBudget = Number(total || 0);
  const allocations = toAllocations(amounts);
  const unassigned = totalBudget - allocations.reduce((sum, { amount }) => sum + amount, 0);

  const applySuggestion = async () => {
    const suggestion = await run(() => loadSuggestion({ eventId, totalBudget }).unwrap());
    if (suggestion) setAmounts(toAmounts(suggestion));
  };
  const save = async () => {
    if (await run(() => saveBudget({ eventId, totalBudget, allocations }).unwrap(), 'Budget saved.')) onClose();
  };
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <TextField label="Total budget (₹)" type="number" min={0} className="flex-1" value={total} onChange={({ target }) => setTotal(target.value)} />
        <Button variant="secondary" disabled={totalBudget <= 0} isBusy={isBusy} onClick={() => void applySuggestion()}>Suggest a split</Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {budgetCategories.map((category) => (
          <TextField
            key={category} label={humanize(category)} type="number" min={0} value={amounts[category] ?? ''}
            onChange={({ target }) => setAmounts({ ...amounts, [category]: target.value })}
          />
        ))}
      </div>
      <div className="mt-4">
        {unassigned < 0 ? (
          <ErrorNote>The categories are {formatMoney(-unassigned)} above the total.</ErrorNote>
        ) : (
          <p className="text-muted">{formatMoney(unassigned)} not assigned to a category.</p>
        )}
      </div>
      <DialogActions onCancel={onClose}>
        <Button disabled={unassigned < 0} isBusy={isBusy} onClick={() => void save()}>Save budget</Button>
      </DialogActions>
    </>
  );
};
