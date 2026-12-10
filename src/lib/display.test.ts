import { describe, expect, test } from 'vitest';
import { dayLabel, ordinal, repeatsLabel, timeLabel } from './display';

describe('dayLabel', () => {
  const now = '2026-12-10T12:00';
  test.each([
    ['2026-12-10', 'Today'],
    ['2026-12-09', 'Yesterday'],
    ['2026-12-11', 'Tomorrow'],
    ['2026-12-08', 'Tue, 8 Dec'],
    ['2025-12-08', 'Mon, 8 Dec 2025'],
  ])('%s -> %s', (day, want) => {
    expect(dayLabel(day, now)).toBe(want);
  });
});

describe('timeLabel', () => {
  test.each([
    ['2026-12-10T09:05', '9:05 am'],
    ['2026-12-10T00:00', '12:00 am'],
    ['2026-12-10T12:30', '12:30 pm'],
    ['2026-12-10T21:45', '9:45 pm'],
  ])('%s -> %s', (dt, want) => {
    expect(timeLabel(dt)).toBe(want);
  });
});

describe('ordinal', () => {
  test.each([
    [1, '1st'], [2, '2nd'], [3, '3rd'], [4, '4th'], [11, '11th'], [12, '12th'], [13, '13th'],
    [21, '21st'], [22, '22nd'], [23, '23rd'], [31, '31st'],
  ])('%i -> %s', (n, want) => {
    expect(ordinal(n)).toBe(want);
  });
});

describe('repeatsLabel', () => {
  test('monthly names the day of month', () => {
    expect(repeatsLabel('monthly', '2027-01-05T09:00', 5)).toBe('every month on the 5th');
  });
  test('monthly uses the chosen day even when a short month moved it', () => {
    expect(repeatsLabel('monthly', '2027-02-28T09:00', 31)).toBe('every month on the 31st');
  });
  test('weekly names the weekday', () => {
    expect(repeatsLabel('weekly', '2026-12-12T07:00', 12)).toBe('every Saturday');
  });
  test('yearly names the date', () => {
    expect(repeatsLabel('yearly', '2027-03-15T09:00', 15)).toBe('every year on 15 Mar');
  });
});
