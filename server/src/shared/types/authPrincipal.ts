import type { UserRole } from '../../constants';
import type { EventDocument } from '../../modules/event/event.model';

/** The logged-in person. Guests come from an invitation, so they carry their eventId. */
export interface AuthPrincipal {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  eventId?: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends AuthPrincipal {}
    interface Request {
      event?: EventDocument;
    }
  }
}
