import { Button } from './Button';

export const Pagination = ({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) =>
  totalPages <= 1 ? null : (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-4">
      <Button variant="secondary" size="small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>
      <Button variant="secondary" size="small" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
