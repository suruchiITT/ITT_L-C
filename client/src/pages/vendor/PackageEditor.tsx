import { Trash2 } from 'lucide-react';
import { z } from 'zod';
import type { Vendor } from '@/api/types';
import { useUpdateOwnVendorMutation } from '@/api/vendorApi';
import { Button, IconButton } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { useAction } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { formatMoney } from '@/lib/format';
import { optionalText, positiveAmount, requiredText } from '@/lib/schemas';

const packageSchema = z.object({ name: requiredText('Name the package', 100), description: optionalText, price: positiveAmount });

export const PackageEditor = ({ vendor: { packages } }: { vendor: Vendor }) => {
  const [updateOwnVendor] = useUpdateOwnVendorMutation();
  const { run, isBusy: isRemoving } = useAction();
  const { form, field, submit, submitError, isBusy } = useFormSubmit({
    schema: packageSchema,
    defaultValues: { name: '', description: '', price: '' as never },
    onSubmit: async (newPackage) => {
      await updateOwnVendor({ packages: [...packages, newPackage] }).unwrap();
      form.reset();
    },
  });
  const removePackage = (index: number) => run(() => updateOwnVendor({ packages: packages.filter((_, position) => position !== index) }).unwrap());
  return (
    <>
      <ul className="divide-y divide-line">
        {packages.map(({ name, description, price }, index) => (
          <li key={`${name}-${index}`} className="flex items-center justify-between gap-3 py-2">
            <span><span className="font-semibold">{name}</span>, {formatMoney(price)}<span className="block text-sm text-muted">{description}</span></span>
            <IconButton label={`Remove ${name}`} icon={<Trash2 className="size-4" />} disabled={isRemoving} onClick={() => void removePackage(index)} />
          </li>
        ))}
      </ul>
      <form className="mt-3 grid items-start gap-3 border-t border-line pt-4 sm:grid-cols-2" noValidate onSubmit={submit}>
        {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
        <TextField label="Package name" {...field('name')} />
        <TextField label="Price (₹)" type="number" min={0} {...field('price')} />
        <TextField label="What is included (optional)" className="sm:col-span-2" {...field('description')} />
        <Button type="submit" variant="secondary" className="justify-self-start" isBusy={isBusy}>Add package</Button>
      </form>
    </>
  );
};
