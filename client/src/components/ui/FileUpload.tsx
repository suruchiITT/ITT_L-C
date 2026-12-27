import { Upload } from 'lucide-react';
import { type ChangeEvent, useRef } from 'react';
import { useUploadFileMutation } from '@/api/authApi';
import type { Attachment } from '@/api/types';
import { useAction, useToast } from '@/hooks/useAction';
import { Button } from './Button';

const largestFile = 10 * 1024 * 1024;

interface FilePickerProps {
  label: string;
  accept: string;
  size?: 'small' | 'medium';
  isBusy?: boolean;
  onPick: (file: File) => void;
}

export const FilePicker = ({ label, accept, size = 'small', isBusy, onPick }: FilePickerProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const showToast = useToast();
  const handleChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    target.value = ''; // Lets the user pick the same file again after an error.
    if (!file) return;
    if (file.size > largestFile) showToast('Choose a file smaller than 10 MB.', 'error');
    else onPick(file);
  };
  return (
    <>
      <input ref={inputRef} type="file" accept={accept} className="hidden" aria-label={label} onChange={handleChange} />
      <Button variant="secondary" size={size} isBusy={isBusy} icon={<Upload className="size-4" />} onClick={() => inputRef.current?.click()}>
        {label}
      </Button>
    </>
  );
};

interface FileUploadProps {
  label: string;
  accept?: string;
  onUploaded: (file: Attachment) => void;
}

/** Stores the file first and then hands its address to the form. */
export const FileUpload = ({ label, accept = 'image/*,.pdf', onUploaded }: FileUploadProps) => {
  const [uploadFile] = useUploadFileMutation();
  const { run, isBusy } = useAction();
  const handlePick = async (file: File) => {
    const uploadedFile = await run(() => uploadFile(file).unwrap());
    if (uploadedFile) onUploaded(uploadedFile);
  };
  return <FilePicker label={label} accept={accept} isBusy={isBusy} onPick={(file) => void handlePick(file)} />;
};
