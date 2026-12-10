import { describe, expect, test } from 'vitest';
import { addDays, nextOccurrence, toLocalDateTime } from './dates';

describe('toLocalDateTime', () => {
  test('formats a Date as local YYYY-MM-DDTHH:mm with zero padding', () => {
    expect(toLocalDateTime(new Date(2026, 0, 5, 9, 7))).toBe('2026-01-05T09:07');
  });
});

describe('addDays', () => {
  test('rolls over month and year boundaries', () => {
    expect(addDays('2026-12-30T10:00', 3)).toBe('2027-01-02T10:00');
  });
});

describe('nextOccurrence', () => {
  test.each([
    // [from, frequency, anchorDay, want]
    ['2026-03-05T09:00', 'monthly', 5, '2026-04-05T09:00'],
    ['2026-12-15T10:30', 'monthly', 15, '2027-01-15T10:30'],
    ['2026-01-31T09:00', 'monthly', 31, '2026-02-28T09:00'],
    ['2026-02-28T09:00', 'monthly', 31, '2026-03-31T09:00'],
    ['2026-03-31T09:00', 'monthly', 31, '2026-04-30T09:00'],
    ['2028-01-31T09:00', 'monthly', 31, '2028-02-29T09:00'],
    ['2026-12-29T08:00', 'weekly', 29, '2027-01-05T08:00'],
    ['2028-02-29T09:00', 'yearly', 29, '2029-02-28T09:00'],
    ['2026-06-10T09:00', 'yearly', 10, '2027-06-10T09:00'],
  ] as const)('%s %s (day %i) -> %s', (from, frequency, anchorDay, want) => {
    expect(nextOccurrence(from, frequency, anchorDay)).toBe(want);
  });
});
