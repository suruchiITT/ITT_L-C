const millisecondsPerDay = 86_400_000;

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatMoney = (amount: number): string => rupees.format(amount);

/** Short form used in India: 1,20,000 becomes ₹1.2L and 1,20,00,000 becomes ₹1.2Cr. */
export const formatShortMoney = (amount: number): string => {
  const units = [
    { size: 10_000_000, suffix: 'Cr' },
    { size: 100_000, suffix: 'L' },
  ];
  const unit = units.find(({ size }) => Math.abs(amount) >= size);
  return unit ? `₹${Number((amount / unit.size).toFixed(1))}${unit.suffix}` : formatMoney(amount);
};

// The server stores event days as midnight UTC, so they are also shown in UTC.
export const formatDay = (date: string, options: Intl.DateTimeFormatOptions = {}): string =>
  new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...options, timeZone: 'UTC' });

export const formatDayRange = (startDate: string, endDate: string): string => {
  const [firstDay, lastDay] = [formatDay(startDate), formatDay(endDate)];
  return firstDay === lastDay ? firstDay : `${formatDay(startDate, { year: undefined })} – ${lastDay}`;
};

/** Moments such as "message sent" are shown in the reader's own time zone. */
export const formatMoment = (date: string): string =>
  new Date(date).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatTime = (time: string): string => {
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours < 12 ? 'am' : 'pm';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
};

export const toDateInput = (date?: string | Date | null): string => (date ? new Date(date).toISOString().slice(0, 10) : '');

/** Today in the user's own time zone, as yyyy-mm-dd. */
export const todayInput = (): string => {
  const now = new Date();
  return toDateInput(new Date(now.getTime() - now.getTimezoneOffset() * 60_000));
};

export const daysUntil = (date: string): number =>
  Math.round((Date.parse(toDateInput(date)) - Date.parse(todayInput())) / millisecondsPerDay);

export const describeDaysLeft = (daysLeft: number): string => {
  if (daysLeft === 0) return 'Today';
  if (daysLeft === 1) return 'Tomorrow';
  return daysLeft > 0 ? `In ${daysLeft} days` : `${-daysLeft} ${daysLeft === -1 ? 'day' : 'days'} ago`;
};

const specialNames: Record<string, string> = {
  DJ_MUSIC: 'DJ and music',
  PANDIT_OFFICIANT: 'Pandit or officiant',
  NON_VEGETARIAN: 'Non-vegetarian',
  UPI: 'UPI',
  TODO: 'To do',
  SUPER_ADMIN: 'Administrator',
};

/** Turns a code such as BANK_TRANSFER into "Bank transfer". */
export const humanize = (code: string): string => {
  const words = code.toLowerCase().replaceAll('_', ' ');
  return specialNames[code] ?? words.charAt(0).toUpperCase() + words.slice(1);
};

export const countLabel = (count: number, singular: string, plural = `${singular}s`): string =>
  `${count.toLocaleString('en-IN')} ${count === 1 ? singular : plural}`;
