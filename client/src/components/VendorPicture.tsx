import {
  Building2, Camera, Car, Flower2, Hand, type LucideIcon, Mail, Music4, PersonStanding, Scroll, Sparkles, UtensilsCrossed, Video,
} from 'lucide-react';
import type { Vendor, VendorCategory } from '@/api/types';
import { cn } from '@/lib/cn';

const iconByCategory: Record<VendorCategory, LucideIcon> = {
  VENUE: Building2, CATERING: UtensilsCrossed, PHOTOGRAPHY: Camera, VIDEOGRAPHY: Video, DECORATION: Flower2, DJ_MUSIC: Music4,
  MAKEUP: Sparkles, MEHENDI: Hand, TRANSPORT: Car, PANDIT_OFFICIANT: Scroll, INVITATION_DESIGN: Mail, CHOREOGRAPHY: PersonStanding,
};

const isImage = (url: string): boolean => !url.toLowerCase().endsWith('.pdf');

/** The first portfolio photo, or a coloured tile with the category's icon when there is none yet. */
export const VendorPicture = ({ vendor, className }: { vendor: Pick<Vendor, 'category' | 'portfolio' | 'businessName'>; className?: string }) => {
  const photo = vendor.portfolio.find(({ url }) => isImage(url));
  if (photo) return <img src={photo.url} alt={photo.title} loading="lazy" className={cn('w-full object-cover', className)} />;
  const Icon = iconByCategory[vendor.category];
  return (
    <span className={cn('flex w-full flex-col bg-aubergine-800 text-marigold-400', className)} aria-hidden>
      <span className="toran block shrink-0" />
      <Icon className="m-auto size-12" strokeWidth={1.25} />
    </span>
  );
};
