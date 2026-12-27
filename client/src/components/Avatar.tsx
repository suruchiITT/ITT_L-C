import { cn } from '@/lib/cn';

const getInitials = (name: string): string =>
  name.trim().split(/\s+/).map((word) => word.charAt(0)).slice(0, 2).join('').toUpperCase();

/** The person's picture, or their initials. Hidden from screen readers, because the name is always next to it. */
export const Avatar = ({ name, url, className }: { name: string; url?: string; className?: string }) => {
  const shape = cn('size-10 shrink-0 rounded-full', className);
  if (url) return <img src={url} alt="" className={cn('object-cover', shape)} />;
  return <span aria-hidden className={cn('grid place-items-center bg-marigold-400 text-sm font-bold text-aubergine-900', shape)}>{getInitials(name)}</span>;
};
