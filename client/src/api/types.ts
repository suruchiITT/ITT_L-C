import type {
  budgetCategories, eventPermissions, eventStatuses, eventTypes, guestSides, mealPreferences, paymentMethods, priorities,
  rsvpStatuses, taskPriorities, taskStatuses, vendorCategories,
} from '@/lib/options';

export type UserRole = 'SUPER_ADMIN' | 'PLANNER' | 'VENDOR' | 'GUEST';
export type EventType = (typeof eventTypes)[number];
export type EventStatus = (typeof eventStatuses)[number];
export type EventPermission = (typeof eventPermissions)[number];
export type VendorCategory = (typeof vendorCategories)[number];
export type BudgetCategory = (typeof budgetCategories)[number];
export type PaymentMethod = (typeof paymentMethods)[number];
export type GuestSide = (typeof guestSides)[number];
export type Priority = (typeof priorities)[number];
export type TaskPriority = (typeof taskPriorities)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type RsvpStatus = (typeof rsvpStatuses)[number];
export type MealPreference = (typeof mealPreferences)[number];
export type VendorStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type BookingStatus =
  | 'REQUESTED' | 'QUOTED' | 'NEGOTIATING' | 'CONFIRMED' | 'CONTRACT_SIGNED' | 'DEPOSIT_PAID' | 'COMPLETED' | 'CANCELLED';

export interface Page<TItem> {
  items: TItem[];
  page: number;
  totalItems: number;
  totalPages: number;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface UserProfile extends SessionUser {
  phone?: string;
  status: 'ACTIVE' | 'SUSPENDED';
  emailNotifications: boolean;
  createdAt: string;
}

export interface EmergencyContact {
  name: string;
  role: string;
  phone: string;
}

export interface EventSummary {
  id: string;
  title: string;
  type: EventType;
  subType?: string;
  description?: string;
  startDate: string;
  endDate: string;
  venue: string;
  status: EventStatus;
  totalBudget: number;
  guestCountEstimate: number;
  rsvpDeadline?: string | null;
  shareCode: string;
  emergencyContacts: EmergencyContact[];
  permission: EventPermission;
  isOwner: boolean;
}

export interface EventMember {
  userId: string;
  name: string;
  email?: string;
  avatarUrl?: string;
  kind: 'OWNER' | 'CO_PLANNER' | 'VENDOR';
  permission?: EventPermission;
}

export type ScheduleStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export interface ScheduleItem {
  id: string;
  title: string;
  startTime: string;
  responsiblePerson?: string;
  status: ScheduleStatus;
}

export interface SubEvent {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
  description?: string;
  scheduleItems: ScheduleItem[];
}

export interface EventTemplate {
  id: string;
  name: string;
  type: EventType;
  subType?: string;
  subEvents: { title: string; dayOffset: number; startTime: string; endTime: string }[];
  checklist: { title: string; daysBefore: number; priority: TaskPriority }[];
  budgetSplits: { category: BudgetCategory; percentage: number }[];
}

export interface Activity {
  id: string;
  userName: string;
  action: string;
  resource: string;
  details: string;
  createdAt: string;
}

export interface VendorFile {
  title: string;
  url: string;
}

export interface Vendor {
  id: string;
  userId: string;
  businessName: string;
  category: VendorCategory;
  description?: string;
  phone?: string;
  services: string[];
  priceRange: { min: number; max: number; unit: string };
  serviceArea: string[];
  packages: { name: string; description?: string; price: number }[];
  portfolio: VendorFile[];
  documents?: VendorFile[];
  dailyCapacity: number;
  ratingAverage: number;
  ratingCount: number;
  status: VendorStatus;
  rejectionReason?: string | null;
  createdAt: string;
}

export interface VendorAvailability {
  blockedDates: string[];
  bookedDates: string[];
}

export interface Milestone {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  status: 'PENDING' | 'PAID' | 'CANCELLED';
  paidAt?: string;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
}

export interface Booking {
  id: string;
  eventId: string;
  vendorId: string;
  category: VendorCategory;
  package?: string;
  message?: string;
  requestedDate: string;
  status: BookingStatus;
  offers: { offeredBy: 'VENDOR' | 'PLANNER'; amount: number; note?: string; createdAt: string }[];
  quoteAmount: number | null;
  contractUrl?: string;
  milestones: Milestone[];
  checkedInAt?: string | null;
  cancellationReason?: string;
  createdAt: string;
  side?: 'PLANNER' | 'VENDOR';
  vendor?: { id: string; businessName: string; category: VendorCategory; phone?: string; userId: string; ratingAverage: number };
  event?: { id: string; title: string; venue: string; startDate: string; endDate: string };
  subEvent?: { id: string; title: string; date: string; startTime: string; endTime: string } | null;
}

export interface Review {
  id: string;
  rating: number;
  comment?: string;
  vendorReply?: string;
  createdAt: string;
  reviewer?: { name: string };
}

export interface PendingPayment {
  milestoneId: string;
  bookingId: string;
  title: string;
  amount: number;
  dueDate: string;
  isOverdue: boolean;
  vendorName: string;
}

export interface BudgetCategorySummary {
  category: BudgetCategory;
  allocated: number;
  spent: number;
  committed: number;
  variance: number;
  utilizationPercentage: number;
}

export interface BudgetSummary {
  totalBudget: number;
  totalAllocated: number;
  totalSpent: number;
  totalCommitted: number;
  remaining: number;
  utilizationPercentage: number;
  alertThresholds: number[];
  categories: BudgetCategorySummary[];
  pendingPayments: PendingPayment[];
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: BudgetCategory;
  bookingId: string | null;
  paymentMethod: PaymentMethod;
  receipt?: string;
  date: string;
  vendor?: { businessName: string } | null;
}

export interface Guest {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  side: GuestSide;
  group?: string;
  priority: Priority;
  plusOnes: number;
  rsvpStatus: RsvpStatus;
  attendingPlusOnes: number;
  mealPreference?: MealPreference;
  dietaryNotes?: string;
  tableId: string | null;
  invitationSentAt?: string;
}

export interface RsvpSummary {
  totalInvited: number;
  attending: number;
  declined: number;
  pending: number;
  plusOnes: number;
  expectedHeadcount: number;
  responseRate: number;
  mealPreferences: Record<string, number>;
  dietaryNotes: { name: string; dietaryNotes: string }[];
}

export interface SeatingTable {
  id: string;
  name: string;
  capacity: number;
  usedSeats: number;
}

export interface InvitationDesign {
  templateKey: string;
  subject: string;
  heading: string;
  message: string;
}

export interface InvitationTemplate extends InvitationDesign {
  name: string;
  accentColor: string;
}

export interface GuestUpdate {
  id: string;
  subject: string;
  message: string;
  createdAt: string;
  recipientIds?: string[];
}

export interface Task {
  id: string;
  eventId: string;
  title: string;
  description?: string;
  assigneeId: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  startDate?: string | null;
  dueDate: string;
  isMilestone: boolean;
  dependencies: string[];
  completedAt: string | null;
  assignee?: { name: string } | null;
  event?: { id: string; title: string } | null;
}

export interface Attachment {
  name: string;
  url: string;
}

export interface Conversation {
  id: string;
  eventId: string;
  type: 'DIRECT' | 'GROUP';
  title?: string;
  lastMessageText?: string;
  lastMessageAt: string;
  unreadCount: number;
  participants: { id: string; name: string; avatarUrl?: string; role: UserRole }[];
  event?: { title: string };
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  attachments: Attachment[];
  createdAt: string;
  sender?: { name: string };
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface TaskOverview {
  pendingCount: number;
  overdueCount: number;
  overdue: Task[];
  upcoming: Task[];
}

export interface EventCard {
  id: string;
  title: string;
  type: EventType;
  startDate: string;
  endDate: string;
  venue: string;
  totalBudget: number;
  totalSpent: number;
  budgetUsedPercentage: number;
  daysLeft: number;
  attending: number;
  totalInvited: number;
}

export interface PlannerDashboard {
  events: EventCard[];
  tasks: TaskOverview;
  bookings: { activeCount: number; awaitingAnswer: Booking[] };
  pendingPayments: PendingPayment[];
  recentActivity: Activity[];
}

export interface VendorDashboard {
  vendor: Vendor | null;
  newRequests: Booking[];
  upcomingBookings: Booking[];
  completedCount: number;
  openTaskCount: number;
  earnings: { received: number; expected: number };
}

export interface EventDashboard {
  daysLeft: number;
  budget: BudgetSummary;
  rsvp: RsvpSummary;
  tasks: TaskOverview & { countByStatus: Partial<Record<TaskStatus, number>> };
  bookings: { activeCount: number; awaitingAnswer: Booking[]; countByStatus: Partial<Record<BookingStatus, number>> };
  subEvents: SubEvent[];
  recentActivity: Activity[];
}

export interface PeriodCount {
  period: string;
  total: number;
}

export interface EventAnalytics {
  budget: BudgetSummary;
  rsvp: RsvpSummary;
  tasks: { countByStatus: Partial<Record<TaskStatus, number>>; completionRate: number; completedPerWeek: PeriodCount[] };
  vendors: {
    bookingId: string; vendorName: string; category: VendorCategory; ratingAverage: number; ratingCount: number;
    agreedPrice: number; paid: number; status: BookingStatus;
  }[];
}

export interface PlatformAnalytics {
  usersByRole: Partial<Record<UserRole, number>>;
  eventsByType: Partial<Record<EventType, number>>;
  vendorsByStatus: Partial<Record<VendorStatus, number>>;
  vendorsByCategory: Partial<Record<VendorCategory, number>>;
  bookingsByStatus: Partial<Record<BookingStatus, number>>;
  bookingValue: number;
  eventsPerMonth: PeriodCount[];
  topVendors: Vendor[];
}

export interface DayPlan {
  day: string;
  subEvents: SubEvent[];
  bookings: Booking[];
  tasks: Task[];
  emergencyContacts: EmergencyContact[];
}

export interface SystemConfig {
  duplicateExpenseWindowHours: number;
  budgetAlertThresholds: number[];
  paymentReminderDays: number;
  taskReminderDays: number;
  rsvpReminderDays: number;
}

export interface PublicSchedule {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  venue?: string;
}

export interface SharedEvent {
  title: string;
  type: EventType;
  startDate: string;
  endDate: string;
  venue: string;
  description?: string;
  hostName?: string;
  schedule: PublicSchedule[];
}

export interface GuestPortal {
  guest: Guest;
  event: { id: string; title: string; startDate: string; endDate: string; venue: string; rsvpDeadline?: string | null };
  invitation: { subject: string; heading: string; message: string; accentColor: string };
  schedule: PublicSchedule[];
  tableName: string | null;
  updates: GuestUpdate[];
}
