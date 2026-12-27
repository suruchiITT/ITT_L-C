import type { ReactNode } from 'react';
import type { Review } from '@/api/types';
import { Stars } from '@/components/ui/Rating';
import { formatMoment } from '@/lib/format';

/** The vendor's own page adds a reply form under each review. */
export const ReviewList = ({ reviews, renderFooter }: { reviews: Review[]; renderFooter?: (review: Review) => ReactNode }) => (
  <ul className="divide-y divide-line">
    {reviews.map((review) => (
      <li key={review.id} className="py-4 first:pt-0 last:pb-0">
        <div className="flex flex-wrap items-center gap-x-3">
          <Stars rating={review.rating} />
          <span className="font-semibold">{review.reviewer?.name ?? 'A planner'}</span>
          <span className="text-sm text-muted">{formatMoment(review.createdAt)}</span>
        </div>
        {review.comment && <p className="mt-1">{review.comment}</p>}
        {review.vendorReply && (
          <p className="mt-2 rounded-lg bg-surface px-3 py-2">
            <span className="font-semibold">Vendor's reply: </span>
            {review.vendorReply}
          </p>
        )}
        {renderFooter?.(review)}
      </li>
    ))}
  </ul>
);
