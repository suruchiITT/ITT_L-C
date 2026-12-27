import type { Vendor } from '@/api/types';
import { useGetOwnVendorQuery } from '@/api/vendorApi';
import { StatusBadge } from '@/components/ui/Badge';
import { PageLoader, QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { BusinessForm } from './BusinessForm';
import { PackageEditor } from './PackageEditor';
import { PortfolioEditor } from './PortfolioEditor';
import { ApprovalNotice } from './VendorDashboard';

const isNotFound = (error: unknown): boolean => typeof error === 'object' && error !== null && 'status' in error && error.status === 404;

const ProfileEditor = ({ vendor }: { vendor: Vendor }) => (
  <>
    <ApprovalNotice vendor={vendor} />
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Panel title="Business details" action={<StatusBadge status={vendor.status} />}><BusinessForm key={vendor.status} vendor={vendor} /></Panel>
      <div className="space-y-5">
        <Panel title="Packages"><PackageEditor vendor={vendor} /></Panel>
        <Panel title="Portfolio"><PortfolioEditor vendor={vendor} /></Panel>
      </div>
    </div>
  </>
);

const VendorProfilePage = () => {
  const vendorQuery = useGetOwnVendorQuery();
  const isNew = isNotFound(vendorQuery.error);
  return (
    <>
      <PageHeader title="Business profile" description={isNew ? 'This is what planners see when they search.' : undefined} />
      {vendorQuery.isLoading && <PageLoader />}
      {isNew && <Panel className="max-w-2xl"><BusinessForm /></Panel>}
      {!isNew && !vendorQuery.isLoading && <QueryView query={vendorQuery}>{(vendor) => <ProfileEditor vendor={vendor} />}</QueryView>}
    </>
  );
};

export default VendorProfilePage;
