import type { BusinessRule } from '../../shared/rules/ruleEngine';
import { addDays, daysBetween } from '../../shared/utils/dateUtils';

interface EventDates {
  startDate: Date;
  endDate: Date;
  rsvpDeadline?: Date | null;
}

const longestEventDays = 60;

export const eventDateRules: BusinessRule<EventDates>[] = [
  {
    code: 'EVENT_DATE_ORDER',
    evaluate: ({ startDate, endDate }) =>
      endDate < startDate ? 'The end date cannot be before the start date.' : null,
  },
  {
    code: 'EVENT_TOO_LONG',
    evaluate: ({ startDate, endDate }) =>
      endDate > addDays(startDate, longestEventDays) ? `An event can last up to ${longestEventDays} days.` : null,
  },
  {
    code: 'RSVP_DEADLINE',
    evaluate: ({ startDate, rsvpDeadline }) =>
      rsvpDeadline && daysBetween(rsvpDeadline, startDate) <= 0
        ? 'The RSVP deadline must be before the event starts.'
        : null,
  },
];

export const isWithinEvent = (date: Date, { startDate, endDate }: EventDates): boolean =>
  daysBetween(startDate, date) >= 0 && daysBetween(date, endDate) >= 0;
