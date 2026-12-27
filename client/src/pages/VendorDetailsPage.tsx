import { ArrowLeft, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Vendor } from '@/api/types';
import { useGetAvailabilityQuery, useGetVendorQuery, useListVendorReviewsQuery } from '@/api/vendorApi';
import { useCurrentUser } from '@/app/store';
import { BookedDays } from '@/components/BookedDays';
import { ReviewList } from '@/components/ReviewList';
import { VendorPicture } from '@/components/VendorPicture';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { QueryView } from '@/components/ui/Feedback';
import { Panel } from '@/components/ui/Panel';
import { Rating } from '@/components/ui/Rating';
import { formatMoney, humanize } from '@/lib/format';
import { BookingRequestForm } from './BookingRequestForm';

const PackagePanel = ({ packages }: { packages: Vendor['packages'] }) => (
  <Panel title="Packages">
    {packages.length === 0 && <p className="text-muted">No packages listed. Send a request for a quote.</p>}
    <ul className="divide-y divide-line">
      {packages.map(({ name, description, price }) => (
        <li key={name} className="flex justify-between gap-4 py-3">
          <span><span className="font-semibold">{name}</span><span className="block text-muted">{description}</span></span>
          <span className="tabular font-semibold">{formatMoney(price)}</span>
        </li>
      ))}
    </ul>
  </Panel>
);

const PortfolioPanel = ({ vendor }: { vendor: Vendor }) =>
  vendor.portfolio.length === 0 ? null : (
    <Panel title="Portfolio">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {vendor.portfolio.map((photo) => (
          <li key={photo.url}>
            <a href={photo.url} target="_blank" rel="noreferrer" title={photo.title}>
              <VendorPicture vendor={{ ...vendor, portfolio: [photo] }} className="aspect-square rounded-lg" />
            </a>
          </li>
        ))}
      </ul>
    </Panel>
  );

const VendorProfile = ({ vendor }: { vendor: Vendor }) => {
  const { data: availability } = useGetAvailabilityQuery(vendor.id);
  const { data: reviews = [] } = useListVendorReviewsQuery(vendor.id);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const isPlanner = useCurrentUser()?.role === 'PLANNER';
  const { min, max, unit } = vendor.priceRange;
  return (
    <>
      <div className="mb-6 overflow-hidden rounded-xl border border-line bg-panel sm:grid sm:grid-cols-[2fr_3fr]">
        <VendorPicture vendor={vendor} className="h-52 sm:h-full" />
        <div className="p-6">
          <p className="text-muted">{humanize(vendor.category)} in {vendor.serviceArea.join(', ')}</p>
          <h1 className="font-display text-4xl leading-tight">{vendor.businessName}</h1>
          <Rating average={vendor.ratingAverage} count={vendor.ratingCount} />
          <p className="mt-3 max-w-prose">{vendor.description}</p>
          <p className="mt-3 text-lg"><strong>{formatMoney(min)} to {formatMoney(max)}</strong> <span className="text-muted">{unit}</span></p>
          {isPlanner && <Button className="mt-4" icon={<Send className="size-4" />} onClick={() => setIsRequestOpen(true)}>Ask for a quote</Button>}
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-5">
          <PackagePanel packages={vendor.packages} />
          <PortfolioPanel vendor={vendor} />
          <Panel title="Reviews">{reviews.length === 0 ? <p className="text-muted">No reviews yet.</p> : <ReviewList reviews={reviews} />}</Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Services"><div className="flex flex-wrap gap-2">{vendor.services.map((service) => <Badge key={service}>{service}</Badge>)}</div></Panel>
          <Panel title="Availability">{availability && <BookedDays {...availability} />}</Panel>
        </div>
      </div>
      <Dialog title={`Ask ${vendor.businessName} for a quote`} isOpen={isRequestOpen} onClose={() => setIsRequestOpen(false)}>
        <BookingRequestForm vendor={vendor} onClose={() => setIsRequestOpen(false)} />
      </Dialog>
    </>
  );
};

const VendorDetailsPage = () => {
  const { vendorId = '' } = useParams();
  const [searchParams] = useSearchParams();
  return (
    <>
      <Link to={`/vendors?${searchParams}`} className="mb-4 inline-flex items-center gap-1 font-semibold text-rani-700 hover:underline">
        <ArrowLeft className="size-4" aria-hidden /> All vendors
      </Link>
      <QueryView query={useGetVendorQuery(vendorId)}>{(vendor) => <VendorProfile vendor={vendor} />}</QueryView>
    </>
  );
};

export default VendorDetailsPage;
