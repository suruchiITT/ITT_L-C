import type { Types } from 'mongoose';
import { type BudgetCategory, COMMITTED_BOOKING_STATUSES } from '../../constants';
import { ruleViolation } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { formatRupees, percentageOf, roundMoney, sumMoney } from '../../shared/utils/moneyUtils';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import type { EventDocument } from '../event/event.model';
import { eventTemplateService } from '../event/eventTemplate.service';
import type { VendorRecord } from '../vendor/vendor.model';
import { budgetItemRepository } from './budget.repository';
import type { SetBudgetInput } from './budget.validation';
import { checkBudgetAlerts } from './budgetAlert.service';
import type { BudgetItemRecord } from './budgetItem.model';

const toCategorySummary = ({ category, allocated, spent }: BudgetItemRecord, committed: number) => ({
  category,
  allocated,
  spent,
  /** Agreed with a vendor but not paid yet. */
  committed,
  variance: roundMoney(allocated - spent),
  utilizationPercentage: percentageOf(spent, allocated),
});

/** Every unpaid vendor payment, soonest first. */
const listPendingPayments = async (eventIds: unknown[]) => {
  const filter = { eventId: { $in: eventIds }, status: { $in: COMMITTED_BOOKING_STATUSES }, 'milestones.status': 'PENDING' };
  const bookings = await bookingRepository.findMany(filter as never, { populate: { path: 'vendor', select: 'businessName' } });
  const now = new Date();
  const payments = bookings.flatMap((booking) =>
    booking.milestones
      .filter(({ status }) => status === 'PENDING')
      .map(({ _id, title, amount, dueDate }) => ({
        milestoneId: String(_id), bookingId: booking.id as string, title, amount, dueDate, isOverdue: dueDate < now,
        vendorName: (booking.get('vendor') as VendorRecord | null)?.businessName ?? 'Vendor',
      })),
  );
  return payments.sort((first, second) => first.dueDate.getTime() - second.dueDate.getTime());
};

const getSummary = async (event: EventDocument) => {
  const [items, committedByCategory, pendingPayments] = await Promise.all([
    budgetItemRepository.findMany({ eventId: event._id }, { sort: { allocated: -1 } }),
    bookingRepository.sumPendingPayments(event._id),
    listPendingPayments([event._id]),
  ]);
  const categories = items.map((item) => toCategorySummary(item, committedByCategory.get(item.category) ?? 0));
  const totalSpent = sumMoney(categories.map(({ spent }) => spent));
  return {
    totalBudget: event.totalBudget,
    totalAllocated: sumMoney(categories.map(({ allocated }) => allocated)),
    totalSpent,
    totalCommitted: sumMoney(categories.map(({ committed }) => committed)),
    remaining: roundMoney(event.totalBudget - totalSpent),
    utilizationPercentage: percentageOf(totalSpent, event.totalBudget),
    alertThresholds: event.budgetAlertThresholds,
    categories,
    pendingPayments,
  };
};

const getRemainingForCategory = async (eventId: Types.ObjectId, category: BudgetCategory): Promise<number> => {
  const [item, committedByCategory] = await Promise.all([
    budgetItemRepository.findOne({ eventId, category }),
    bookingRepository.sumPendingPayments(eventId),
  ]);
  if (!item) return 0;
  return roundMoney(item.allocated - item.spent - (committedByCategory.get(category) ?? 0));
};

const assertFitsTotal = ({ totalBudget, allocations }: SetBudgetInput): void => {
  const totalAllocated = sumMoney(allocations.map(({ amount }) => amount));
  if (totalAllocated > totalBudget) {
    throw ruleViolation(`The categories add up to ${formatRupees(totalAllocated)}, which is more than the total budget.`);
  }
};

/** Categories left out are removed, unless money was already spent on them. */
const saveAllocations = async (eventId: Types.ObjectId, allocations: SetBudgetInput['allocations']): Promise<void> => {
  const keptCategories = allocations.map(({ category }) => category);
  const omitted = { eventId, category: { $nin: keptCategories } };
  await budgetItemRepository.deleteMany({ ...omitted, spent: 0 });
  await budgetItemRepository.updateMany(omitted, { allocated: 0 });
  await Promise.all(
    allocations.map(({ category, amount }) => budgetItemRepository.saveItem(eventId, category, { allocated: amount })),
  );
};

const setBudget = async (event: EventDocument, actor: AuthPrincipal, input: SetBudgetInput) => {
  assertFitsTotal(input);
  event.set({ totalBudget: input.totalBudget, budgetAlertThresholds: input.alertThresholds ?? event.budgetAlertThresholds });
  await event.save();
  await saveAllocations(event._id, input.allocations);
  await checkBudgetAlerts(event._id);
  await auditService.record(actor, {
    action: 'BUDGET_UPDATED', resource: 'BUDGET', resourceId: event._id, eventId: event._id,
    details: `${actor.name} set the budget to ${formatRupees(input.totalBudget)}`,
  });
  realtimeGateway.announceEventChange(event._id, 'BUDGET');
  return getSummary(event);
};

/** Suggested split for this kind of event, taken from its template. */
const suggestAllocations = async (event: EventDocument, totalBudget: number) => {
  const template = await eventTemplateService.findBestTemplate(event.type, event.subType);
  return (template?.budgetSplits ?? []).map(({ category, percentage }) => ({
    category, percentage, amount: roundMoney((totalBudget * percentage) / 100),
  }));
};

export const budgetService = { getSummary, getRemainingForCategory, setBudget, suggestAllocations, listPendingPayments };
