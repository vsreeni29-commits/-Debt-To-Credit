import { describe, expect, test } from 'vitest';
import { buildSetup, nextDayOfMonth } from './setup';

describe('nextDayOfMonth', () => {
  test.each([
    ['2026-12-10T12:00', 15, '2026-12-15T09:00'],
    ['2026-12-10T12:00', 1, '2027-01-01T09:00'],
    ['2026-12-10T12:00', 10, '2027-01-10T09:00'], // today, but 9am already passed
    ['2026-12-10T08:00', 10, '2026-12-10T09:00'], // today, still before 9am
    ['2026-11-10T12:00', 31, '2026-11-30T09:00'], // November has 30 days
  ] as const)('from %s, day %i -> %s', (now, day, want) => {
    expect(nextDayOfMonth(now, day, '09:00')).toBe(want);
  });
});

describe('buildSetup', () => {
  const ids = () => 'salary-rule';

  test('turns salary and payday into a monthly salary credit', () => {
    const { settings, recurring } = buildSetup(
      { currency: 'INR', salary: 7500000, payday: 1, balance: 6000000, creditLimit: 10000000, creditUsed: 1500000 },
      '2026-12-10T12:00',
      ids,
    );
    expect(settings).toMatchObject({
      currency: 'INR',
      openingBalance: 6000000,
      creditLimit: 10000000,
      openingCreditUsed: 1500000,
    });
    expect(settings.categories.length).toBeGreaterThan(0);
    expect(recurring).toEqual([
      {
        id: 'salary-rule',
        title: 'Salary',
        amount: 7500000,
        kind: 'income',
        account: 'debit',
        category: 'Salary',
        frequency: 'monthly',
        anchorDay: 1,
        nextDue: '2027-01-01T09:00',
        remaining: null,
        active: true,
      },
    ]);
  });

  test('without a salary no salary credit is created', () => {
    const { recurring } = buildSetup(
      { currency: 'INR', salary: 0, payday: 1, balance: 0, creditLimit: 0, creditUsed: 0 },
      '2026-12-10T12:00',
      ids,
    );
    expect(recurring).toEqual([]);
  });
});
