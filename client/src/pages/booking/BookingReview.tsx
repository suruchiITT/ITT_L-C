import { useState } from 'react';
import type { Booking } from '@/api/types';
import { useAddReviewMutation, useGetBookingReviewQuery } from '@/api/vendorApi';
import { ReviewList } from '@/components/ReviewList';
import { Button } from '@/components/ui/Button';
import { TextAreaField } from '@/components/ui/Fields';
import { Panel } from '@/components/ui/Panel';
import { RatingInput } from '@/components/ui/Rating';
import { useAction } from '@/hooks/useAction';

const ReviewForm = ({ bookingId }: { bookingId: string }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [addReview] = useAddReviewMutation();
  const { run, isBusy } = useAction();
  return (
    <div className="space-y-4">
      <RatingInput value={rating} onChange={setRating} />
      <TextAreaField label="Comment (optional)" value={comment} onChange={({ target }) => setComment(target.value)} />
      <Button disabled={rating === 0} isBusy={isBusy} onClick={() => void run(() => addReview({ bookingId, rating, comment: comment || undefined }).unwrap(), 'Thank you for your review.')}>
        Publish review
      </Button>
    </div>
  );
};

export const BookingReview = ({ booking }: { booking: Booking }) => {
  const { data: review, isSuccess } = useGetBookingReviewQuery(booking.id);
  if (!isSuccess || (!review && booking.side === 'VENDOR')) return null;
  return <Panel title={review ? 'Review' : `How was ${booking.vendor?.businessName}?`}>{review ? <ReviewList reviews={[review]} /> : <ReviewForm bookingId={booking.id} />}</Panel>;
};
