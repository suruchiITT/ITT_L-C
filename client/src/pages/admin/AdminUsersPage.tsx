import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { type UserFilters, useDeleteUserMutation, useListUsersQuery, useSetAccountStatusMutation } from '@/api/adminApi';
import type { UserProfile } from '@/api/types';
import { StatusBadge } from '@/components/ui/Badge';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { SelectField, TextField } from '@/components/ui/Fields';
import { PageHeader, TableFrame } from '@/components/ui/Panel';
import { Pagination } from '@/components/ui/Pagination';
import { useAction } from '@/hooks/useAction';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatDay, humanize } from '@/lib/format';
import { toOptions } from '@/lib/options';

const UserRow = ({ user, onDelete }: { user: UserProfile; onDelete: () => void }) => {
  const [setAccountStatus] = useSetAccountStatusMutation();
  const { run, isBusy } = useAction();
  const isActive = user.status === 'ACTIVE';
  const toggleStatus = () =>
    run(() => setAccountStatus({ userId: user.id, status: isActive ? 'SUSPENDED' : 'ACTIVE' }).unwrap(), isActive ? `${user.name} is suspended.` : `${user.name} can log in again.`);
  return (
    <tr>
      <td><span className="font-medium">{user.name}</span><span className="block text-sm text-muted">{user.email}</span></td>
      <td>{humanize(user.role)}</td>
      <td><StatusBadge status={user.status} /></td>
      <td className="whitespace-nowrap text-muted">{formatDay(user.createdAt)}</td>
      <td>
        {user.role !== 'SUPER_ADMIN' && (
          <div className="flex justify-end gap-2">
            <Button size="small" variant="secondary" isBusy={isBusy} onClick={() => void toggleStatus()}>{isActive ? 'Suspend' : 'Reactivate'}</Button>
            <IconButton label={`Delete ${user.name}`} icon={<Trash2 className="size-4" />} onClick={onDelete} />
          </div>
        )}
      </td>
    </tr>
  );
};

const FilterRow = ({ filters, onChange }: { filters: UserFilters; onChange: (filters: UserFilters) => void }) => (
  <div className="mb-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
    <TextField label="Search" type="search" placeholder="Name or email" value={filters.search ?? ''} onChange={({ target }) => onChange({ ...filters, search: target.value, page: 1 })} />
    <SelectField label="Role" options={toOptions(['PLANNER', 'VENDOR', 'SUPER_ADMIN'])} emptyLabel="Every role" value={filters.role ?? ''} onChange={({ target }) => onChange({ ...filters, role: target.value, page: 1 })} />
    <SelectField label="Status" options={toOptions(['ACTIVE', 'SUSPENDED'])} emptyLabel="Every status" value={filters.status ?? ''} onChange={({ target }) => onChange({ ...filters, status: target.value, page: 1 })} />
  </div>
);

const AdminUsersPage = () => {
  const [filters, setFilters] = useState<UserFilters>({ page: 1 });
  const [deleting, setDeleting] = useState<UserProfile | null>(null);
  const [deleteUser] = useDeleteUserMutation();
  const { run, isBusy } = useAction();
  const usersQuery = useListUsersQuery(useDebouncedValue(filters));
  const confirmDelete = async () => {
    if (deleting) await run(() => deleteUser(deleting.id).unwrap(), 'The account was deleted.');
    setDeleting(null);
  };
  return (
    <>
      <PageHeader title="Users" />
      <FilterRow filters={filters} onChange={setFilters} />
      <QueryView query={usersQuery}>
        {({ items, page, totalPages }) => (
          <>
            {items.length === 0 ? (
              <EmptyState title="No users found" />
            ) : (
              <TableFrame label="Users">
                <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Joined</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>{items.map((user) => <UserRow key={user.id} user={user} onDelete={() => setDeleting(user)} />)}</tbody>
              </TableFrame>
            )}
            <Pagination page={page} totalPages={totalPages} onChange={(newPage) => setFilters({ ...filters, page: newPage })} />
          </>
        )}
      </QueryView>
      <ConfirmDialog
        title={`Delete ${deleting?.name}?`} description="The name, email and phone number are erased for good. This cannot be undone. Suspend the account if you only want to block it." confirmLabel="Delete account"
        isOpen={deleting !== null} isBusy={isBusy} onConfirm={() => void confirmDelete()} onClose={() => setDeleting(null)}
      />
    </>
  );
};

export default AdminUsersPage;
