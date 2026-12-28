import type { Activity } from '@/api/types';
import { formatMoment } from '@/lib/format';

export const ActivityList = ({ items }: { items: Activity[] }) =>
  items.length === 0 ? (
    <p className="text-muted">Changes made by you and your team appear here.</p>
  ) : (
    <ul className="space-y-3">
      {items.map(({ id, details, createdAt }) => (
        <li key={id} className="border-l-2 border-marigold-400 pl-3">
          <p className="leading-snug break-words">{details}</p>
          <p className="text-sm text-muted">{formatMoment(createdAt)}</p>
        </li>
      ))}
    </ul>
  );
