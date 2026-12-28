import { humanize } from './format';

/** The same fixed lists as server/src/constants. */
export const eventTypes = ['WEDDING', 'CORPORATE', 'BIRTHDAY', 'SOCIAL', 'CUSTOM'] as const;
export const eventStatuses = ['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'] as const;
export const eventPermissions = ['VIEW', 'EDIT', 'ADMIN'] as const;
export const vendorCategories = [
  'VENUE', 'CATERING', 'PHOTOGRAPHY', 'VIDEOGRAPHY', 'DECORATION', 'DJ_MUSIC', 'MAKEUP', 'MEHENDI',
  'TRANSPORT', 'PANDIT_OFFICIANT', 'INVITATION_DESIGN', 'CHOREOGRAPHY',
] as const;
export const budgetCategories = [...vendorCategories, 'ATTIRE', 'MISCELLANEOUS'] as const;
export const paymentMethods = ['UPI', 'BANK_TRANSFER', 'CARD', 'CASH', 'CHEQUE'] as const;
export const guestSides = ['BRIDE', 'GROOM', 'BOTH', 'HOST'] as const;
export const priorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
export const taskPriorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export const taskStatuses = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'] as const;
export const rsvpStatuses = ['PENDING', 'ATTENDING', 'DECLINED'] as const;
export const mealPreferences = ['VEGETARIAN', 'NON_VEGETARIAN', 'VEGAN', 'JAIN'] as const;

export interface Option {
  value: string;
  label: string;
}

/** Said the same way everywhere: in lists, filters and charts. */
export const rsvpLabels: Record<(typeof rsvpStatuses)[number], string> = {
  ATTENDING: 'Coming',
  DECLINED: 'Not coming',
  PENDING: 'No answer yet',
};

export const rsvpOptions: Option[] = rsvpStatuses.map((value) => ({ value, label: rsvpLabels[value] }));

export const toOptions = (codes: readonly string[]): Option[] => codes.map((value) => ({ value, label: humanize(value) }));
