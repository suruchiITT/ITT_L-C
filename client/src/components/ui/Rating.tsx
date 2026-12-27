import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';
import { countLabel } from '@/lib/format';

export const Rating = ({ average, count }: { average: number; count: number }) =>
  count === 0 ? (
    <span className="text-sm text-muted">No reviews yet</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="size-4 fill-marigold-400 text-marigold-700" aria-hidden />
      <span className="font-semibold">{average.toFixed(1)}</span>
      <span className="text-muted">({countLabel(count, 'review')})</span>
    </span>
  );

const stars = [1, 2, 3, 4, 5];

export const Stars = ({ rating }: { rating: number }) => (
  <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex">
    {stars.map((star) => (
      <Star key={star} className={cn('size-4', star <= rating ? 'fill-marigold-400 text-marigold-700' : 'text-line')} aria-hidden />
    ))}
  </span>
);

/** Real radio buttons, so the rating also works with the arrow keys. */
export const RatingInput = ({ value, onChange }: { value: number; onChange: (rating: number) => void }) => (
  <fieldset>
    <legend className="mb-1 text-sm font-semibold">Rating</legend>
    <div className="flex gap-1">
      {stars.map((star) => (
        <label key={star} className="cursor-pointer rounded has-focus-visible:outline-2 has-focus-visible:outline-rani-600">
          <input type="radio" name="rating" className="sr-only" checked={value === star} onChange={() => onChange(star)} />
          <span className="sr-only">{countLabel(star, 'star')}</span>
          <Star className={cn('size-8', star <= value ? 'fill-marigold-400 text-marigold-700' : 'text-muted')} aria-hidden />
        </label>
      ))}
    </div>
  </fieldset>
);
