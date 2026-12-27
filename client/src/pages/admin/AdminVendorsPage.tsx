import { useState } from 'react';
import { useApproveVendorMutation, useListPendingVendorsQuery, useRejectVendorMutation } from '@/api/adminApi';
import type { Vendor } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogActions } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { TextAreaField } from '@/components/ui/Fields';
import { Details, PageHeader, Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { formatMoment, formatMoney, humanize } from '@/lib/format';

const RejectDialog = ({ vendor, onClose }: { vendor: Vendor; onClose: () => void }) => {
  const [reason, setReason] = useState('');
  const [rejectVendor] = useRejectVendorMutation();
  const { run, isBusy } = useAction();
  const reject = async () => {
    if (await run(() => rejectVendor({ vendorId: vendor.id, reason }).unwrap(), `${vendor.businessName} was asked for changes.`)) onClose();
  };
  return (
    <Dialog title={`Reject ${vendor.businessName}?`} description="The vendor sees your reason and can correct the profile." isOpen onClose={onClose}>
      <TextAreaField label="What needs to change" value={reason} onChange={({ target }) => setReason(target.value)} />
      <DialogActions onCancel={onClose}><Button variant="danger" disabled={!reason.trim()} isBusy={isBusy} onClick={() => void reject()}>Reject profile</Button></DialogActions>
    </Dialog>
  );
};

const PendingVendor = ({ vendor, onReject }: { vendor: Vendor; onReject: () => void }) => {
  const [approveVendor] = useApproveVendorMutation();
  const { run, isBusy } = useAction();
  const { businessName, category, description, serviceArea, services, priceRange, phone, documents = [], createdAt } = vendor;
  return (
    <Panel title={businessName} action={<span className="text-sm text-muted">Sent {formatMoment(createdAt)}</span>}>
      {description && <p className="mb-4">{description}</p>}
      <Details
        items={[
          { label: 'Category', value: humanize(category) },
          { label: 'Cities', value: serviceArea.join(', ') },
          { label: 'Services', value: services.join(', ') || 'None listed' },
          { label: 'Price', value: `${formatMoney(priceRange.min)} to ${formatMoney(priceRange.max)} ${priceRange.unit}` },
          { label: 'Phone', value: phone ?? 'Not given' },
          {
            label: 'Documents',
            value: documents.length === 0 ? 'None uploaded' : documents.map(({ url, title }) => <a key={url} href={url} target="_blank" rel="noreferrer" className="mr-3 text-rani-700 underline">{title}</a>),
          },
        ]}
      />
      <div className="mt-5 flex gap-3">
        <Button isBusy={isBusy} onClick={() => void run(() => approveVendor(vendor.id).unwrap(), `${businessName} is approved.`)}>Approve</Button>
        <Button variant="danger" onClick={onReject}>Reject</Button>
      </div>
    </Panel>
  );
};

const AdminVendorsPage = () => {
  const [rejecting, setRejecting] = useState<Vendor | null>(null);
  return (
    <>
      <PageHeader title="Vendor approvals" description="Check the details and documents before planners can find the vendor." />
      <QueryView query={useListPendingVendorsQuery()}>
        {(vendors) =>
          vendors.length === 0 ? (
            <EmptyState title="Nobody is waiting">New vendor profiles appear here.</EmptyState>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-2">{vendors.map((vendor) => <PendingVendor key={vendor.id} vendor={vendor} onReject={() => setRejecting(vendor)} />)}</div>
          )
        }
      </QueryView>
      {rejecting && <RejectDialog vendor={rejecting} onClose={() => setRejecting(null)} />}
    </>
  );
};

export default AdminVendorsPage;
