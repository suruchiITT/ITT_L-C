import { useState } from 'react';
import { z } from 'zod';
import type { Vendor, VendorFile } from '@/api/types';
import { useRegisterVendorMutation, useUpdateOwnVendorMutation } from '@/api/vendorApi';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Fields';
import { FileUpload } from '@/components/ui/FileUpload';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { toOptions, vendorCategories } from '@/lib/options';
import { commaList, moneyAmount, optionalPhone, optionalText, requiredText, wholeNumber } from '@/lib/schemas';

const businessSchema = z
  .object({
    businessName: requiredText('Enter the business name', 150),
    category: z.enum(vendorCategories, 'Choose a category'),
    description: optionalText,
    phone: optionalPhone,
    services: commaList,
    serviceArea: commaList.refine((cities) => cities.length > 0, 'Enter at least one city'),
    minimumPrice: moneyAmount,
    maximumPrice: moneyAmount,
    priceUnit: requiredText('For example: per event', 50),
    dailyCapacity: wholeNumber(1, 50),
  })
  .refine(({ minimumPrice, maximumPrice }) => maximumPrice >= minimumPrice, { message: 'Must be at least the lowest price', path: ['maximumPrice'] });

type BusinessValues = z.infer<typeof businessSchema>;

const toFormValues = (vendor?: Vendor) => ({
  businessName: vendor?.businessName ?? '', category: vendor?.category ?? ('' as never), description: vendor?.description ?? '',
  phone: vendor?.phone ?? '', services: (vendor?.services.join(', ') ?? '') as never, serviceArea: (vendor?.serviceArea.join(', ') ?? '') as never,
  minimumPrice: vendor?.priceRange.min ?? 0, maximumPrice: vendor?.priceRange.max ?? 0, priceUnit: vendor?.priceRange.unit ?? 'per event',
  dailyCapacity: vendor?.dailyCapacity ?? 1,
});

const toDetails = ({ minimumPrice, maximumPrice, priceUnit, dailyCapacity: _dailyCapacity, ...details }: BusinessValues) => ({
  ...details, priceRange: { min: minimumPrice, max: maximumPrice, unit: priceUnit },
});

const DocumentField = ({ documents, onChange }: { documents: VendorFile[]; onChange: (documents: VendorFile[]) => void }) => (
  <div className="sm:col-span-2">
    <p className="font-semibold">Verification documents</p>
    <p className="mb-2 text-sm text-muted">Business licence or GST certificate. Only administrators can see them.</p>
    <ul className="mb-2 space-y-1">{documents.map(({ url, title }) => <li key={url}><a href={url} target="_blank" rel="noreferrer" className="text-rani-700 underline">{title}</a></li>)}</ul>
    <FileUpload label="Add document" onUploaded={({ url, name }) => onChange([...documents, { url, title: name }])} />
  </div>
);

/** New and rejected profiles are sent for approval; approved ones are simply saved. */
export const BusinessForm = ({ vendor }: { vendor?: Vendor }) => {
  const [registerVendor] = useRegisterVendorMutation();
  const [updateOwnVendor] = useUpdateOwnVendorMutation();
  const [documents, setDocuments] = useState<VendorFile[]>(vendor?.documents ?? []);
  const showToast = useToast();
  const needsApproval = !vendor || vendor.status === 'REJECTED';
  const { field, submit, submitError, isBusy } = useFormSubmit<BusinessValues>({
    schema: businessSchema,
    defaultValues: toFormValues(vendor),
    onSubmit: async (values) => {
      if (needsApproval) await registerVendor({ ...toDetails(values), documents }).unwrap();
      else await updateOwnVendor({ ...toDetails(values), dailyCapacity: values.dailyCapacity }).unwrap();
      showToast(needsApproval ? 'Sent for approval.' : 'Profile saved.');
    },
  });
  return (
    <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={submit}>
      {submitError && <div className="sm:col-span-2"><ErrorNote>{submitError}</ErrorNote></div>}
      <TextField label="Business name" className="sm:col-span-2" {...field('businessName')} />
      <SelectField label="Category" options={toOptions(vendorCategories)} emptyLabel="Choose a category" disabled={!needsApproval} {...field('category')} />
      <TextField label="Phone (optional)" type="tel" {...field('phone')} />
      <TextAreaField label="About your business" className="sm:col-span-2" {...field('description')} />
      <TextField label="Services" hint="Separate with commas" className="sm:col-span-2" {...field('services')} />
      <TextField label="Cities you serve" hint="Separate with commas" className="sm:col-span-2" {...field('serviceArea')} />
      <TextField label="Lowest price (₹)" type="number" min={0} {...field('minimumPrice')} />
      <TextField label="Highest price (₹)" type="number" min={0} {...field('maximumPrice')} />
      <TextField label="Price is" placeholder="per event, per plate" {...field('priceUnit')} />
      {!needsApproval && <TextField label="Events per day" type="number" min={1} hint="How many you can serve on one day" {...field('dailyCapacity')} />}
      {needsApproval && <DocumentField documents={documents} onChange={setDocuments} />}
      <Button type="submit" className="sm:col-span-2 sm:justify-self-end" isBusy={isBusy}>{needsApproval ? 'Send for approval' : 'Save details'}</Button>
    </form>
  );
};
