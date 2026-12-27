export const USER_ROLES = ['SUPER_ADMIN', 'PLANNER', 'VENDOR', 'GUEST'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED', 'DELETED'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const EVENT_TYPES = ['WEDDING', 'CORPORATE', 'BIRTHDAY', 'SOCIAL', 'CUSTOM'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_STATUSES = ['PLANNING', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

// Ordered from weakest to strongest; the order is used to compare permissions.
export const EVENT_PERMISSIONS = ['VIEW', 'EDIT', 'ADMIN'] as const;
export type EventPermission = (typeof EVENT_PERMISSIONS)[number];

export const VENDOR_CATEGORIES = [
  'VENUE',
  'CATERING',
  'PHOTOGRAPHY',
  'VIDEOGRAPHY',
  'DECORATION',
  'DJ_MUSIC',
  'MAKEUP',
  'MEHENDI',
  'TRANSPORT',
  'PANDIT_OFFICIANT',
  'INVITATION_DESIGN',
  'CHOREOGRAPHY',
] as const;
export type VendorCategory = (typeof VENDOR_CATEGORIES)[number];

export const BUDGET_CATEGORIES = [...VENDOR_CATEGORIES, 'ATTIRE', 'MISCELLANEOUS'] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export const VENDOR_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[number];

export const BOOKING_STATUSES = [
  'REQUESTED',
  'QUOTED',
  'NEGOTIATING',
  'CONFIRMED',
  'CONTRACT_SIGNED',
  'DEPOSIT_PAID',
  'COMPLETED',
  'CANCELLED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Statuses in which the vendor is committed to the event. */
export const COMMITTED_BOOKING_STATUSES: BookingStatus[] = [
  'CONFIRMED',
  'CONTRACT_SIGNED',
  'DEPOSIT_PAID',
  'COMPLETED',
];
export const OPEN_BOOKING_STATUSES: BookingStatus[] = ['REQUESTED', 'QUOTED', 'NEGOTIATING'];

export const MILESTONE_STATUSES = ['PENDING', 'PAID', 'CANCELLED'] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'CHEQUE'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const GUEST_SIDES = ['BRIDE', 'GROOM', 'BOTH', 'HOST'] as const;
export type GuestSide = (typeof GUEST_SIDES)[number];

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type GuestPriority = (typeof PRIORITIES)[number];

export const RSVP_STATUSES = ['PENDING', 'ATTENDING', 'DECLINED'] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const MEAL_PREFERENCES = ['VEGETARIAN', 'NON_VEGETARIAN', 'VEGAN', 'JAIN'] as const;
export type MealPreference = (typeof MEAL_PREFERENCES)[number];

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'BLOCKED', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const CONVERSATION_TYPES = ['DIRECT', 'GROUP'] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const SCHEDULE_ITEM_STATUSES = ['PENDING', 'IN_PROGRESS', 'DONE'] as const;
export type ScheduleItemStatus = (typeof SCHEDULE_ITEM_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'BUDGET_ALERT',
  'PAYMENT_REMINDER',
  'TASK_ASSIGNED',
  'TASK_REMINDER',
  'TASK_OVERDUE',
  'RSVP_DEADLINE',
  'RSVP_RECEIVED',
  'BOOKING_UPDATE',
  'EVENT_COUNTDOWN',
  'EVENT_SHARED',
  'VENDOR_REVIEW',
  'VENDOR_APPROVAL',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const DEFAULT_BUDGET_THRESHOLDS = [50, 80, 100];
