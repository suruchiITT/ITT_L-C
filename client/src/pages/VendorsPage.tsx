import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Vendor } from '@/api/types';
import { useSearchVendorsQuery, type VendorSearch } from '@/api/vendorApi';
import { VendorPicture } from '@/components/VendorPicture';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { PageHeader } from '@/components/ui/Panel';
import { Pagination } from '@/components/ui/Pagination';
import { Rating } from '@/components/ui/Rating';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { countLabel, formatShortMoney, humanize, todayInput } from '@/lib/format';
import { toOptions, vendorCategories } from '@/lib/options';

const sortOptions = [
  { value: 'RATING', label: 'Best rated' },
  { value: 'PRICE_LOW', label: 'Lowest price' },
  { value: 'PRICE_HIGH', label: 'Highest price' },
  { value: 'NEWEST', label: 'Newest' },
];

const ratingOptions = [
  { value: '3', label: '3 stars and more' },
  { value: '4', label: '4 stars and more' },
];

const VendorCard = ({ vendor, linkSuffix }: { vendor: Vendor; linkSuffix: string }) => (
  <li>
    <Link to={`/vendors/${vendor.id}${linkSuffix}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-panel hover:border-rani-500">
      <VendorPicture vendor={vendor} className="h-40" />
      <span className="flex flex-1 flex-col p-4">
        <span className="text-sm text-muted">{humanize(vendor.category)}</span>
        <span className="font-display text-xl leading-tight group-hover:underline">{vendor.businessName}</span>
        <span className="mt-1 mb-3 text-sm text-muted">{vendor.serviceArea.join(', ')}</span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <Rating average={vendor.ratingAverage} count={vendor.ratingCount} />
          <span className="text-sm"><strong>from {formatShortMoney(vendor.priceRange.min)}</strong> {vendor.priceRange.unit}</span>
        </span>
      </span>
    </Link>
  </li>
);

const FilterPanel = ({ filters, onChange }: { filters: VendorSearch; onChange: (filters: VendorSearch) => void }) => {
  const bind = (name: keyof VendorSearch) => ({
    value: String(filters[name] ?? ''),
    onChange: ({ target }: { target: { value: string } }) => onChange({ ...filters, [name]: target.value, page: 1 }),
  });
  return (
    <div className="mb-6 grid gap-3 rounded-xl border border-line bg-panel p-4 sm:grid-cols-2 lg:grid-cols-4">
      <TextField label="Name or service" type="search" placeholder="Mandap, candid, dhol" {...bind('search')} />
      <SelectField label="Category" options={toOptions(vendorCategories)} emptyLabel="All categories" {...bind('category')} />
      <TextField label="City" placeholder="Jaipur" {...bind('location')} />
      <TextField label="Free on" type="date" min={todayInput()} {...bind('availableOn')} />
      <TextField label="Starting price up to (₹)" type="number" min={0} {...bind('maxPrice')} />
      <SelectField label="Rating" options={ratingOptions} emptyLabel="Any rating" {...bind('minRating')} />
      <SelectField label="Sort by" options={sortOptions} {...bind('sortBy')} />
    </div>
  );
};

const VendorsPage = () => {
  const [searchParams] = useSearchParams();
  const eventId = searchParams.get('eventId');
  const [filters, setFilters] = useState<VendorSearch>({ sortBy: 'RATING', page: 1 });
  const vendorsQuery = useSearchVendorsQuery(useDebouncedValue(filters));
  return (
    <>
      <PageHeader title="Find vendors" description="Every vendor here has been checked and approved." />
      <FilterPanel filters={filters} onChange={setFilters} />
      <QueryView query={vendorsQuery}>
        {({ items, page, totalItems, totalPages }) =>
          items.length === 0 ? (
            <EmptyState title="No vendors match">Try another city or remove a filter.</EmptyState>
          ) : (
            <>
              <p className="mb-3 text-muted" aria-live="polite">{countLabel(totalItems, 'vendor')}</p>
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((vendor) => <VendorCard key={vendor.id} vendor={vendor} linkSuffix={eventId ? `?eventId=${eventId}` : ''} />)}
              </ul>
              <Pagination page={page} totalPages={totalPages} onChange={(newPage) => setFilters({ ...filters, page: newPage })} />
            </>
          )
        }
      </QueryView>
    </>
  );
};

export default VendorsPage;
