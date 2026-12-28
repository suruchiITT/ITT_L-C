import type { Types } from 'mongoose';
import { percentageOf, sumMoney } from '../../shared/utils/moneyUtils';
import { eventRepository } from '../event/event.repository';
import { notificationService } from '../notification/notification.service';
import { budgetItemRepository } from './budget.repository';

/** The highest threshold the spending has reached, or 0 when none is reached. */
export const findReachedThreshold = (utilization: number, thresholds: number[]): number =>
  Math.max(0, ...thresholds.filter((threshold) => utilization >= threshold));

/** Alerts once per threshold. If spending drops again, the alert is re-armed. */
export const checkBudgetAlerts = async (eventId: Types.ObjectId): Promise<void> => {
  const event = await eventRepository.findById(eventId);
  if (!event || event.totalBudget <= 0) return;
  const items = await budgetItemRepository.findMany({ eventId });
  const utilization = percentageOf(sumMoney(items.map(({ spent }) => spent)), event.totalBudget);
  const reached = findReachedThreshold(utilization, event.budgetAlertThresholds);
  if (reached === event.lastBudgetAlert) return;

  const filter = { _id: eventId, lastBudgetAlert: event.lastBudgetAlert };
  const updatedEvent = await eventRepository.updateOne(filter, { lastBudgetAlert: reached });
  if (!updatedEvent || reached < event.lastBudgetAlert) return;
  await notificationService.notify({
    userIds: notificationService.plannerIds(event), type: 'BUDGET_ALERT',
    title: reached >= 100 ? 'The budget is used up' : `${reached}% of the budget is used`,
    message: `${event.title} has used ${utilization}% of its budget.`, link: `/events/${event.id}/budget`,
  });
};
