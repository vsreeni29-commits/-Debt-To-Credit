import { describe, expect, test } from 'vitest';
import { reducer } from './state';
import type { AppData, RecurringRule } from './types';

const emi: RecurringRule = {
  id: 'emi', title: 'Car EMI', amount: 1250000, kind: 'expense', account: 'debit', category: 'EMI & Loans',
  frequency: 'monthly', anchorDay: 5, nextDue: '2026-12-05T09:00', remaining: 10, active: true,
};

const base: AppData = {
  version: 1,
  settings: { currency: 'INR', openingBalance: 0, creditLimit: 0, openingCreditUsed: 0, categories: [] },
  transactions: [],
  recurring: [],
};

describe('app state', () => {
  test('saving a recurring payment that is already due posts it', () => {
    const next = reducer(base, { type: 'saveRule', rule: emi, now: '2026-12-05T09:00' });
    expect(next.transactions).toHaveLength(1);
    expect(next.recurring[0]).toMatchObject({ remaining: 9, nextDue: '2027-01-05T09:00' });
  });

  test('deleting a recurring payment keeps the transactions it already added', () => {
    const posted = reducer(base, { type: 'saveRule', rule: emi, now: '2026-12-05T09:00' });
    const next = reducer(posted, { type: 'deleteRule', id: 'emi' });
    expect(next.recurring).toEqual([]);
    expect(next.transactions).toHaveLength(1);
  });

  test('a paused payment is not posted when its date passes', () => {
    const saved = reducer(base, { type: 'saveRule', rule: { ...emi, nextDue: '2027-01-05T09:00' }, now: '2026-12-10T09:00' });
    const paused = reducer(saved, { type: 'pauseRule', id: 'emi' });
    const later = reducer(paused, { type: 'tick', now: '2027-02-10T09:00' });
    expect(later.transactions).toEqual([]);
  });

  test('editing a recurring payment replaces it rather than adding another', () => {
    const saved = reducer(base, { type: 'saveRule', rule: { ...emi, nextDue: '2027-01-05T09:00' }, now: '2026-12-10T09:00' });
    const edited = reducer(saved, { type: 'saveRule', rule: { ...emi, nextDue: '2027-01-05T09:00', amount: 1300000 }, now: '2026-12-10T09:00' });
    expect(edited.recurring).toHaveLength(1);
    expect(edited.recurring[0].amount).toBe(1300000);
  });
});
