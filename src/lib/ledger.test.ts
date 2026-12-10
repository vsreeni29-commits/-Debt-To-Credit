import { describe, expect, test } from 'vitest';
import { computeBalances, monthSummary } from './ledger';
import type { Settings, Transaction } from './types';

const settings: Settings = {
  currency: 'INR',
  openingBalance: 5000000, // ₹50,000
  creditLimit: 10000000, // ₹1,00,000
  openingCreditUsed: 2000000, // ₹20,000 already owed
  categories: [],
};

const NOW = '2026-12-10T12:00';

let seq = 0;
function txn(partial: Partial<Transaction>): Transaction {
  return {
    id: `t${++seq}`,
    title: 'Test',
    amount: 100000,
    kind: 'expense',
    account: 'debit',
    category: 'Other',
    date: '2026-12-01T10:00',
    ...partial,
  };
}

describe('computeBalances', () => {
  test('with no transactions shows the opening position', () => {
    expect(computeBalances(settings, [], NOW)).toEqual({
      balance: 5000000,
      creditUsed: 2000000,
      availableCredit: 8000000,
      creditLimit: 10000000,
    });
  });

  test('a debit expense lowers the balance and leaves credit alone', () => {
    const b = computeBalances(settings, [txn({ amount: 150000, account: 'debit' })], NOW);
    expect(b.balance).toBe(4850000);
    expect(b.availableCredit).toBe(8000000);
  });

  test('a credit expense lowers available credit and leaves the balance alone', () => {
    const b = computeBalances(settings, [txn({ amount: 300000, account: 'credit' })], NOW);
    expect(b.balance).toBe(5000000);
    expect(b.creditUsed).toBe(2300000);
    expect(b.availableCredit).toBe(7700000);
  });

  test('income into the bank raises the balance', () => {
    const b = computeBalances(settings, [txn({ kind: 'income', account: 'debit', amount: 7500000 })], NOW);
    expect(b.balance).toBe(12500000);
  });

  test('a refund onto the card frees up credit', () => {
    const b = computeBalances(settings, [txn({ kind: 'income', account: 'credit', amount: 50000 })], NOW);
    expect(b.creditUsed).toBe(1950000);
    expect(b.balance).toBe(5000000);
  });

  test('paying the card bill moves money from the balance to the card', () => {
    const b = computeBalances(settings, [txn({ kind: 'card_payment', amount: 2000000 })], NOW);
    expect(b.balance).toBe(3000000);
    expect(b.creditUsed).toBe(0);
    expect(b.availableCredit).toBe(10000000);
  });

  test('transactions dated in the future do not count yet', () => {
    const b = computeBalances(settings, [txn({ amount: 100000, date: '2026-12-10T12:01' })], NOW);
    expect(b.balance).toBe(5000000);
  });

  test('a transaction at exactly now counts', () => {
    const b = computeBalances(settings, [txn({ amount: 100000, date: NOW })], NOW);
    expect(b.balance).toBe(4900000);
  });
});

describe('monthSummary', () => {
  const txns = [
    txn({ amount: 300000, account: 'debit', date: '2026-12-02T09:00' }),
    txn({ amount: 100000, account: 'credit', date: '2026-12-03T09:00' }),
    txn({ amount: 900000, account: 'credit', date: '2026-11-30T23:59' }), // last month
    txn({ kind: 'income', amount: 7500000, date: '2026-12-01T09:00' }),
    txn({ kind: 'card_payment', amount: 500000, date: '2026-12-05T09:00' }),
    txn({ amount: 999900, account: 'debit', date: '2026-12-20T09:00' }), // future
  ];

  test('splits this month’s spending into debit and credit', () => {
    expect(monthSummary(txns, '2026-12', NOW)).toEqual({
      debitSpent: 300000,
      creditSpent: 100000,
      totalSpent: 400000,
      income: 7500000,
      cardPaid: 500000,
      creditShare: 0.25,
    });
  });

  test('credit share is null when nothing was spent', () => {
    expect(monthSummary([], '2026-12', NOW).creditShare).toBeNull();
  });
});
