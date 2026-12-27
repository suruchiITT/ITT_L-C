import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useDeleteTemplateMutation, useListTemplatesQuery } from '@/api/adminApi';
import type { EventTemplate } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Dialog } from '@/components/ui/Dialog';
import { QueryView } from '@/components/ui/Feedback';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { countLabel, humanize } from '@/lib/format';
import { TemplateForm } from './TemplateForm';

const TemplateCard = ({ template, onEdit, onDelete }: { template: EventTemplate; onEdit: () => void; onDelete: () => void }) => (
  <Panel title={template.name}>
    <p className="text-muted">{humanize(template.type)}</p>
    <p className="mt-2">
      {countLabel(template.subEvents.length, 'ceremony', 'ceremonies')}, {countLabel(template.checklist.length, 'task')},{' '}
      {countLabel(template.budgetSplits.length, 'budget category', 'budget categories')}
    </p>
    <div className="mt-4 flex gap-2">
      <Button size="small" variant="secondary" onClick={onEdit}>Edit</Button>
      <Button size="small" variant="danger" onClick={onDelete}>Delete</Button>
    </div>
  </Panel>
);

const TemplatesPage = () => {
  const [formTemplate, setFormTemplate] = useState<EventTemplate | 'NEW' | null>(null);
  const [deleting, setDeleting] = useState<EventTemplate | null>(null);
  const [deleteTemplate] = useDeleteTemplateMutation();
  const { run, isBusy } = useAction();
  const confirmDelete = async () => {
    if (deleting) await run(() => deleteTemplate(deleting.id).unwrap(), 'Template deleted.');
    setDeleting(null);
  };
  return (
    <>
      <PageHeader title="Event templates" description="New events start with the checklist, ceremonies and budget split of their template." action={<Button icon={<Plus className="size-5" />} onClick={() => setFormTemplate('NEW')}>New template</Button>} />
      <QueryView query={useListTemplatesQuery()}>
        {(templates) => (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => <TemplateCard key={template.id} template={template} onEdit={() => setFormTemplate(template)} onDelete={() => setDeleting(template)} />)}
          </div>
        )}
      </QueryView>
      <Dialog title={formTemplate === 'NEW' ? 'New template' : 'Edit template'} isWide isOpen={formTemplate !== null} onClose={() => setFormTemplate(null)}>
        <TemplateForm template={formTemplate === 'NEW' ? undefined : (formTemplate ?? undefined)} onClose={() => setFormTemplate(null)} />
      </Dialog>
      <ConfirmDialog
        title={`Delete ${deleting?.name}?`} description="Events that already use it keep their checklist." confirmLabel="Delete template"
        isOpen={deleting !== null} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}
      />
    </>
  );
};

export default TemplatesPage;
