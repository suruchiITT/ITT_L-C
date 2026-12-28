import { useState } from 'react';
import { z } from 'zod';
import { useLogExpenseMutation } from '@/api/planningApi';
import { useListEventBookingsQuery } from '@/api/vendorApi';
import { Button } from '@/components/ui/Button';
import { DialogActions } from '@/components/ui/Dialog';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { FileUpload } from '@/components/ui/FileUpload';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { getErrorCode } from '@/lib/apiError';
import { todayInput } from '@/lib/format';
import { budgetCategories, paymentMethods, toOptions } from '@/lib/options';
import { positiveAmount, requiredDate, requiredText } from '@/lib/schemas';

const expenseSchema = z.object({
  title: requiredText('What did you pay for?', 150),
  amount: positiveAmount,
  category: z.enum(budgetCategories, 'Choose a category'),
  paymentMethod: z.enum(paymentMethods),
  date: requiredDate('Choose the date'),
  vendorId: z.string(),
});

/** Every vendor this event has a booking with, listed once. */
const useVendorOptions = (eventId: string) => {
  const { data: bookings = [] } = useListEventBookingsQuery(eventId);
  const namesById = new Map(bookings.map(({ vendorId, vendor }) => [vendorId, vendor?.businessName ?? 'Vendor']));
  return [...namesById].map(([value, label]) => ({ value, label }));
};

export const ExpenseForm = ({ eventId, onClose }: { eventId: string; onClose: () => void }) => {
  const [logExpense] = useLogExpenseMutation();
  const vendorOptions = useVendorOptions(eventId);
  const [receipt, setReceipt] = useState<{ name: string; url: string } | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const showToast = useToast();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: expenseSchema,
    defaultValues: { title: '', amount: '' as never, category: '' as never, paymentMethod: 'UPI', date: todayInput(), vendorId: '' },
    onSubmit: async ({ vendorId, ...values }) => {
      try {
        // The second click on the button means: "yes, I really paid this twice".
        await logExpense({ eventId, expense: { ...values, vendorId: vendorId || null, receipt: receipt?.url, allowDuplicate: isDuplicate } }).unwrap();
        showToast('Expense added.');
        onClose();
      } catch (error) {
        setIsDuplicate(getErrorCode(error) === 'DUPLICATE_EXPENSE');
        throw error;
      }
    },
  });
  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={submit}>
      {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
      <TextField label="Paid for" className="sm:col-span-2" {...field('title')} />
      <TextField label="Amount (₹)" type="number" min={0} step="0.01" {...field('amount')} />
      <TextField label="Date" type="date" {...field('date')} />
      <SelectField label="Category" options={toOptions(budgetCategories)} emptyLabel="Choose a category" {...field('category')} />
      <SelectField label="Paid by" options={toOptions(paymentMethods)} {...field('paymentMethod')} />
      {vendorOptions.length > 0 && (
        <SelectField label="Vendor (optional)" className="sm:col-span-2" options={vendorOptions} emptyLabel="No vendor" {...field('vendorId')} />
      )}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <FileUpload label={receipt ? 'Replace receipt' : 'Attach receipt'} onUploaded={setReceipt} />
        {receipt && <span className="text-sm text-muted">{receipt.name}</span>}
      </div>
      <div className="sm:col-span-2">
        <DialogActions onCancel={onClose}>
          <Button type="submit" isBusy={isBusy}>{isDuplicate ? 'Add it anyway' : 'Add expense'}</Button>
        </DialogActions>
      </div>
    </form>
  );
};
