import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { countLabel, daysUntil, describeDaysLeft, formatDayRange, formatShortMoney, formatTime, humanize } from './format';

describe('format', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-06-10T12:00:00') }));
  afterEach(() => void vi.useRealTimers());

  it('shortens money the Indian way', () => {
    expect(formatShortMoney(120_000)).toBe('₹1.2L');
    expect(formatShortMoney(25_000_000)).toBe('₹2.5Cr');
    expect(formatShortMoney(9_500)).toBe('₹9,500');
  });

  it('counts days from today', () => {
    expect(daysUntil('2026-06-12T00:00:00.000Z')).toBe(2);
    expect([0, 1, 5, -1].map(describeDaysLeft)).toEqual(['Today', 'Tomorrow', 'In 5 days', '1 day ago']);
  });

  it('shows one day once and a range with both ends', () => {
    expect(formatDayRange('2026-06-12', '2026-06-12')).toBe('12 Jun 2026');
    expect(formatDayRange('2026-06-12', '2026-06-14')).toBe('12 Jun – 14 Jun 2026');
  });

  it('turns codes and times into words', () => {
    expect(humanize('BANK_TRANSFER')).toBe('Bank transfer');
    expect(humanize('DJ_MUSIC')).toBe('DJ and music');
    expect([formatTime('00:05'), formatTime('18:30')]).toEqual(['12:05 am', '6:30 pm']);
    expect([countLabel(1, 'guest'), countLabel(2, 'person', 'people')]).toEqual(['1 guest', '2 people']);
  });
});
