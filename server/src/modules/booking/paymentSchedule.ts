import { ruleViolation } from '../../shared/errors/appError';
import { addDays, daysBetween, startOfDay } from '../../shared/utils/dateUtils';
import { formatRupees, splitByPercentages, sumMoney } from '../../shared/utils/moneyUtils';

export interface PlannedPayment {
  title: string;
  amount: number;
  dueDate: Date;
}

const daysToPayDeposit = 3;

const earlierOf = (first: Date, second: Date): Date => (first < second ? first : second);

/** Default plan: 30% deposit now, 40% halfway to the event, 30% on the event day. */
export const createDefaultSchedule = (totalAmount: number, eventDate: Date, today = startOfDay(new Date())): PlannedPayment[] => {
  const [deposit, interim, final] = splitByPercentages(totalAmount, [30, 40, 30]);
  const halfwayDate = addDays(today, Math.floor(Math.max(0, daysBetween(today, eventDate)) / 2));
  return [
    { title: 'Deposit', amount: deposit, dueDate: earlierOf(addDays(today, daysToPayDeposit), eventDate) },
    { title: 'Second payment', amount: interim, dueDate: earlierOf(halfwayDate, eventDate) },
    { title: 'Final payment', amount: final, dueDate: eventDate },
  ];
};

export const assertScheduleMatchesTotal = (payments: PlannedPayment[], totalAmount: number): void => {
  const scheduledAmount = sumMoney(payments.map(({ amount }) => amount));
  if (scheduledAmount !== totalAmount) {
    throw ruleViolation(
      `The payments add up to ${formatRupees(scheduledAmount)}, but the agreed price is ${formatRupees(totalAmount)}.`,
    );
  }
};
