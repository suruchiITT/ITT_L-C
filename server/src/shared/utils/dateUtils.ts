const millisecondsPerDay = 24 * 60 * 60 * 1000;

/** Event dates are stored as midnight UTC, so all day maths uses UTC too. */
export const startOfDay = (date: Date): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

export const addDays = (date: Date, dayCount: number): Date =>
  new Date(date.getTime() + dayCount * millisecondsPerDay);

export const daysBetween = (from: Date, to: Date): number =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / millisecondsPerDay);

export const isSameDay = (first: Date, second: Date): boolean => daysBetween(first, second) === 0;

/** Matches any time on the given day. */
export const dayRange = (date: Date): { $gte: Date; $lt: Date } => {
  const dayStart = startOfDay(date);
  return { $gte: dayStart, $lt: addDays(dayStart, 1) };
};

export const formatDate = (date: Date): string =>
  date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const laterOf = (first: Date, second: Date): Date => (first > second ? first : second);
