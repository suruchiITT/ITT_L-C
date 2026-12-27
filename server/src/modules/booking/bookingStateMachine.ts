import type { BookingStatus } from '../../constants';
import { conflict } from '../../shared/errors/appError';
import { humanizeCode } from '../../shared/utils/textUtils';

/** Request -> Quote -> Negotiate -> Confirm -> Contract -> Payment -> Completed. */
const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: ['QUOTED', 'CANCELLED'],
  // Quoted -> Quoted lets a vendor correct a quote the planner has not answered yet.
  QUOTED: ['QUOTED', 'NEGOTIATING', 'CONFIRMED', 'CANCELLED'],
  NEGOTIATING: ['QUOTED', 'CANCELLED'],
  CONFIRMED: ['CONTRACT_SIGNED', 'CANCELLED'],
  CONTRACT_SIGNED: ['DEPOSIT_PAID', 'CANCELLED'],
  DEPOSIT_PAID: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const canTransition = (from: BookingStatus, to: BookingStatus): boolean =>
  allowedTransitions[from].includes(to);

export const assertTransition = (from: BookingStatus, to: BookingStatus): void => {
  if (canTransition(from, to)) return;
  const [current, next] = [from, to].map((status) => humanizeCode(status).toLowerCase());
  throw conflict(`A booking that is ${current} cannot become ${next}.`, 'INVALID_BOOKING_STATUS');
};
