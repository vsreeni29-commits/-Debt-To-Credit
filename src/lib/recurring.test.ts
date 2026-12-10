import { describe, expect, test } from 'vitest';
import { monthlyCommitment, postDueRecurring, resumeRule, safeToSpend, upcomingPayments } from './recurring';
import type { RecurringRule } from './types';

function rule(partial: Partial<RecurringRule>): RecurringRule {
  return {
    id: 'r1',
    title: 'Car EMI',
    amount: 1250000,
    kind: 'expense',
    account: 'debit',
    category: 'EMI & Loans',
    frequency: 'monthly',
    anchorDay: 5,
    nextDue: '2026-12-05T09:00',
    remaining: null,
    active: true,
    ...partial,
  };
}

function counter() {
  let n = 0;
  return () => `id${++n}`;
}

describe('postDueRecurring', () => {
  test('posts nothing before the due time', () => {
    const r = rule({ nextDue: '2026-12-05T09:00' });
    const result = postDueRecurring([r], '2026-12-05T08:59', counter());
    expect(result.created).toEqual([]);
    expect(result.rules).toEqual([r]);
  });

  test('posts a due payment as a transaction and schedules next month', () => {
    const result = postDueRecurring([rule({ note: 'HDFC' })], '2026-12-05T09:00', counter());
    expect(result.created).toEqual([
      {
        id: 'id1',
        title: 'Car EMI',
        amount: 1250000,
        kind: 'expense',
        account: 'debit',
        category: 'EMI & Loans',
        date: '2026-12-05T09:00',
        note: 'HDFC',
        recurringId: 'r1',
      },
    ]);
    expect(result.rules[0].nextDue).toBe('2027-01-05T09:00');
  });

  test('catches up on every missed month when the app was not opened', () => {
    const result = postDueRecurring([rule({ nextDue: '2026-09-05T09:00' })], '2026-12-10T12:00', counter());
    expect(result.created.map((t) => t.date)).toEqual([
      '2026-09-05T09:00',
      '2026-10-05T09:00',
      '2026-11-05T09:00',
      '2026-12-05T09:00',
    ]);
    expect(result.rules[0].nextDue).toBe('2027-01-05T09:00');
  });

  test('counts down EMIs left and stops when they run out', () => {
    const result = postDueRecurring(
      [rule({ nextDue: '2026-10-05T09:00', remaining: 2 })],
      '2026-12-10T12:00',
      counter(),
    );
    expect(result.created.map((t) => t.date)).toEqual(['2026-10-05T09:00', '2026-11-05T09:00']);
    expect(result.rules[0].remaining).toBe(0);
    expect(result.rules[0].active).toBe(false);
  });

  test('skips paused payments', () => {
    const result = postDueRecurring([rule({ active: false })], '2026-12-10T12:00', counter());
    expect(result.created).toEqual([]);
  });

  test('keeps the anchor day through short months', () => {
    const result = postDueRecurring(
      [rule({ anchorDay: 31, nextDue: '2027-01-31T09:00' })],
      '2027-03-31T09:00',
      counter(),
    );
    expect(result.created.map((t) => t.date)).toEqual([
      '2027-01-31T09:00',
      '2027-02-28T09:00',
      '2027-03-31T09:00',
    ]);
  });
});

describe('upcomingPayments', () => {
  test('lists future occurrences inside the window in date order', () => {
    const rules = [
      rule({ id: 'a', title: 'Rent', anchorDay: 15, nextDue: '2026-12-15T09:00' }),
      rule({ id: 'b', title: 'Gym', frequency: 'weekly', anchorDay: 12, nextDue: '2026-12-12T07:00' }),
    ];
    const list = upcomingPayments(rules, '2026-12-10T12:00', '2026-12-26T23:59');
    expect(list.map((o) => [o.title, o.date])).toEqual([
      ['Gym', '2026-12-12T07:00'],
      ['Rent', '2026-12-15T09:00'],
      ['Gym', '2026-12-19T07:00'],
      ['Gym', '2026-12-26T07:00'],
    ]);
  });

  test('stops at the last remaining EMI', () => {
    const list = upcomingPayments(
      [rule({ nextDue: '2026-12-15T09:00', anchorDay: 15, remaining: 1 })],
      '2026-12-10T12:00',
      '2027-03-01T00:00',
    );
    expect(list).toHaveLength(1);
  });

  test('leaves out paused payments', () => {
    const list = upcomingPayments([rule({ active: false, nextDue: '2026-12-15T09:00' })], '2026-12-10T12:00', '2027-01-01T00:00');
    expect(list).toEqual([]);
  });
});

describe('safeToSpend', () => {
  const salary = rule({
    id: 's',
    title: 'Salary',
    kind: 'income',
    amount: 7500000,
    category: 'Salary',
    anchorDay: 1,
    nextDue: '2027-01-01T09:00',
  });

  test('subtracts bank payments due before the next salary', () => {
    const rules = [
      salary,
      rule({ id: 'rent', title: 'Rent', amount: 2000000, anchorDay: 15, nextDue: '2026-12-15T09:00' }),
      rule({ id: 'card', title: 'Phone EMI', account: 'credit', amount: 300000, anchorDay: 20, nextDue: '2026-12-20T09:00' }),
      rule({ id: 'bill', title: 'Card autopay', kind: 'card_payment', amount: 500000, anchorDay: 25, nextDue: '2026-12-25T09:00' }),
      rule({ id: 'late', title: 'Car EMI', amount: 1250000, anchorDay: 5, nextDue: '2027-01-05T09:00' }),
    ];
    expect(safeToSpend(5000000, rules, '2026-12-10T12:00')).toEqual({
      payday: '2027-01-01T09:00',
      dueTotal: 2500000,
      safe: 2500000,
    });
  });

  test('looks 30 days ahead when there is no salary set up', () => {
    const rules = [
      rule({ id: 'rent', amount: 2000000, anchorDay: 15, nextDue: '2026-12-15T09:00' }),
      rule({ id: 'far', amount: 999900, anchorDay: 11, nextDue: '2027-01-11T09:00' }),
    ];
    expect(safeToSpend(5000000, rules, '2026-12-10T12:00')).toEqual({
      payday: null,
      dueTotal: 2000000,
      safe: 3000000,
    });
  });
});

describe('resumeRule', () => {
  test('skips the payments missed while paused instead of posting them', () => {
    const paused = rule({ active: false, nextDue: '2026-09-05T09:00' });
    expect(resumeRule(paused, '2026-12-10T12:00')).toMatchObject({
      active: true,
      nextDue: '2027-01-05T09:00',
    });
  });

  test('keeps a future due date as it is', () => {
    const paused = rule({ active: false, nextDue: '2026-12-15T09:00', anchorDay: 15 });
    expect(resumeRule(paused, '2026-12-10T12:00').nextDue).toBe('2026-12-15T09:00');
  });
});

describe('monthlyCommitment', () => {
  test('adds up what goes out and comes in each month on autopilot', () => {
    const rules = [
      rule({ id: 'emi', amount: 1200000 }),
      rule({ id: 'gym', frequency: 'weekly', amount: 30000 }), // 30000 × 52 ÷ 12 = 130000
      rule({ id: 'insurance', frequency: 'yearly', amount: 2400000 }), // ÷ 12 = 200000
      rule({ id: 'card', kind: 'card_payment', amount: 500000 }),
      rule({ id: 'paused', amount: 999900, active: false }),
      rule({ id: 'salary', kind: 'income', amount: 7500000 }),
    ];
    expect(monthlyCommitment(rules)).toEqual({ outflow: 2030000, income: 7500000 });
  });
});
