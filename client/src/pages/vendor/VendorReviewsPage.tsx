import { useState } from 'react';
import type { Review } from '@/api/types';
import { useGetOwnVendorQuery, useListVendorReviewsQuery, useReplyToReviewMutation } from '@/api/vendorApi';
import { ReviewList } from '@/components/ReviewList';
import { Button } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { TextAreaField } from '@/components/ui/Fields';
import { PageHeader, Panel } from '@/components/ui/Panel';
import { Rating } from '@/components/ui/Rating';
import { useAction } from '@/hooks/useAction';

const ReplyForm = ({ review }: { review: Review }) => {
  const [vendorReply, setVendorReply] = useState(review.vendorReply ?? '');
  const [replyToReview] = useReplyToReviewMutation();
  const { run, isBusy } = useAction();
  return (
    <details className="mt-2">
      <summary className="font-semibold text-rani-700">{review.vendorReply ? 'Change reply' : 'Reply'}</summary>
      <div className="mt-2 space-y-2">
        <TextAreaField label="Your public reply" rows={2} value={vendorReply} onChange={({ target }) => setVendorReply(target.value)} />
        <Button size="small" disabled={!vendorReply.trim()} isBusy={isBusy} onClick={() => void run(() => replyToReview({ reviewId: review.id, vendorReply }).unwrap(), 'Reply published.')}>Publish reply</Button>
      </div>
    </details>
  );
};

const VendorReviewsPage = () => {
  const vendorQuery = useGetOwnVendorQuery();
  const reviewsQuery = useListVendorReviewsQuery(vendorQuery.data?.id ?? '', { skip: !vendorQuery.data });
  return (
    <>
      <PageHeader title="Reviews" description={vendorQuery.data && <Rating average={vendorQuery.data.ratingAverage} count={vendorQuery.data.ratingCount} />} />
      <QueryView query={vendorQuery}>
        {() => (
          <QueryView query={reviewsQuery}>
            {(reviews) =>
              reviews.length === 0 ? (
                <EmptyState title="No reviews yet">Planners can review you after a completed booking.</EmptyState>
              ) : (
                <Panel className="max-w-3xl"><ReviewList reviews={reviews} renderFooter={(review) => <ReplyForm review={review} />} /></Panel>
              )
            }
          </QueryView>
        )}
      </QueryView>
    </>
  );
};

export default VendorReviewsPage;
