import { Trash2 } from 'lucide-react';
import type { Vendor, VendorFile } from '@/api/types';
import { useUpdateOwnVendorMutation } from '@/api/vendorApi';
import { IconButton } from '@/components/ui/Button';
import { FileUpload } from '@/components/ui/FileUpload';
import { useAction } from '@/hooks/useAction';

export const PortfolioEditor = ({ vendor: { portfolio } }: { vendor: Vendor }) => {
  const [updateOwnVendor] = useUpdateOwnVendorMutation();
  const { run, isBusy } = useAction();
  const savePortfolio = (photos: VendorFile[], message: string) => void run(() => updateOwnVendor({ portfolio: photos }).unwrap(), message);
  return (
    <>
      <p className="mb-3 text-muted">The first photo is shown in the search results.</p>
      <ul className="mb-3 grid grid-cols-3 gap-3">
        {portfolio.map(({ url, title }) => (
          <li key={url} className="relative">
            <img src={url} alt={title} className="aspect-square w-full rounded-lg object-cover" />
            <IconButton
              label={`Remove ${title}`} icon={<Trash2 className="size-4" />} disabled={isBusy} className="absolute top-1 right-1 bg-panel"
              onClick={() => savePortfolio(portfolio.filter((photo) => photo.url !== url), 'Photo removed.')}
            />
          </li>
        ))}
      </ul>
      <FileUpload label="Add photo" accept="image/png,image/jpeg,image/webp" onUploaded={({ url, name }) => savePortfolio([...portfolio, { url, title: name }], 'Photo added.')} />
    </>
  );
};
