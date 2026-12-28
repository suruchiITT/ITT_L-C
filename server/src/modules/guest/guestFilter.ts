import type { QueryFilter, Types } from 'mongoose';
import { escapeRegex } from '../../shared/utils/textUtils';
import type { GuestRecord } from './guest.model';
import type { GuestSegment } from './guest.validation';

/** Turns the chosen side, group, priority and RSVP answer into a database filter. */
export const buildGuestFilter = (eventId: Types.ObjectId, segment: GuestSegment): QueryFilter<GuestRecord> => {
  const { search, ...exactValues } = segment;
  const chosenValues = Object.fromEntries(Object.entries(exactValues).filter(([, value]) => value));
  const pattern = search ? new RegExp(escapeRegex(search), 'i') : undefined;
  return {
    eventId,
    ...chosenValues,
    ...(pattern && { $or: [{ name: pattern }, { email: pattern }, { phone: pattern }] }),
  } as QueryFilter<GuestRecord>;
};
