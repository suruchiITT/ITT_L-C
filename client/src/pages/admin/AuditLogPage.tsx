import { useState } from 'react';
import { useListAuditLogsQuery } from '@/api/adminApi';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField } from '@/components/ui/Fields';
import { PageHeader, TableFrame } from '@/components/ui/Panel';
import { Pagination } from '@/components/ui/Pagination';
import { formatMoment, humanize } from '@/lib/format';
import { toOptions } from '@/lib/options';

const resources = ['USER', 'EVENT', 'VENDOR', 'BOOKING', 'BUDGET', 'EXPENSE', 'GUEST', 'TASK', 'REVIEW'];

const AuditLogPage = () => {
  const [filters, setFilters] = useState({ page: 1, resource: '' });
  return (
    <>
      <PageHeader title="Audit log" description="Who changed what, newest first." />
      <SelectField label="Show" className="mb-4 max-w-56" options={toOptions(resources)} emptyLabel="Everything" value={filters.resource} onChange={({ target }) => setFilters({ page: 1, resource: target.value })} />
      <QueryView query={useListAuditLogsQuery(filters)}>
        {({ items, page, totalPages }) => (
          <>
            {items.length === 0 ? (
              <EmptyState title="Nothing recorded yet" />
            ) : (
              <TableFrame label="Audit log">
                <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">What happened</th><th scope="col">Action</th></tr></thead>
                <tbody>
                  {items.map(({ id, createdAt, userName, details, action }) => (
                    <tr key={id}><td className="whitespace-nowrap text-muted">{formatMoment(createdAt)}</td><td>{userName}</td><td>{details}</td><td className="text-sm text-muted">{humanize(action)}</td></tr>
                  ))}
                </tbody>
              </TableFrame>
            )}
            <Pagination page={page} totalPages={totalPages} onChange={(newPage) => setFilters({ ...filters, page: newPage })} />
          </>
        )}
      </QueryView>
    </>
  );
};

export default AuditLogPage;
