import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button, IconButton } from './Button';

interface DialogProps {
  title: string;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  isWide?: boolean;
  children: ReactNode;
}

/** Radix moves the focus into the dialog, keeps it there, and closes it with Escape. */
export const Dialog = ({ title, description, isOpen, onClose, isWide, children }: DialogProps) => (
  <RadixDialog.Root open={isOpen} onOpenChange={(isNowOpen) => !isNowOpen && onClose()}>
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 bg-aubergine-900/55" />
      <RadixDialog.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-panel p-6 shadow-2xl',
          isWide ? 'max-w-2xl' : 'max-w-lg',
        )}
        {...(!description && { 'aria-describedby': undefined })}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <RadixDialog.Title className="text-xl font-bold">{title}</RadixDialog.Title>
            {description && <RadixDialog.Description className="mt-1 text-muted">{description}</RadixDialog.Description>}
          </div>
          <RadixDialog.Close asChild>
            <IconButton label="Close" icon={<X className="size-5" />} />
          </RadixDialog.Close>
        </div>
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  </RadixDialog.Root>
);

export const DialogActions = ({ onCancel, children }: { onCancel: () => void; children: ReactNode }) => (
  <div className="mt-6 flex flex-wrap justify-end gap-3">
    <Button variant="secondary" onClick={onCancel}>
      Cancel
    </Button>
    {children}
  </div>
);

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  isOpen: boolean;
  isBusy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog = ({ title, description, confirmLabel, isOpen, isBusy, onConfirm, onClose }: ConfirmDialogProps) => (
  <Dialog title={title} description={description} isOpen={isOpen} onClose={onClose}>
    <DialogActions onCancel={onClose}>
      <Button variant="danger" isBusy={isBusy} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);
