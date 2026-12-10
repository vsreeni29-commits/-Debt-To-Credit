import { describe, expect, test } from 'vitest';
import { EMPTY_FILTER, filterTransactions, listTotals } from './filters';
import type { Transaction } from './types';

const txns: Transaction[] = [
  { id: 'groceries', title: 'BigBasket groceries', amount: 250000, kind: 'expense', account: 'debit', category: 'Groceries', date: '2026-12-02T18:30' },
  { id: 'shoes', title: 'Running shoes', amount: 499900, kind: 'expense', account: 'credit', category: 'Shopping', date: '2026-12-03T23:59', note: 'Nike sale' },
  { id: 'salary', title: 'Salary', amount: 7500000, kind: 'income', account: 'debit', category: 'Salary', date: '2026-12-01T09:00' },
  { id: 'bill', title: 'Card bill', amount: 1000000, kind: 'card_payment', account: 'debit', category: 'Card payment', date: '2026-12-04T00:00' },
  { id: 'refund', title: 'Amazon refund', amount: 50000, kind: 'income', account: 'credit', category: 'Shopping', date: '2026-11-28T10:00' },
];

const ids = (list: Transaction[]) => list.map((t) => t.id);

describe('filterTransactions', () => {
  test('with no filter returns everything, newest first', () => {
    expect(ids(filterTransactions(txns, EMPTY_FILTER))).toEqual(['bill', 'shoes', 'groceries', 'salary', 'refund']);
  });

  test('within the same minute, the one added last comes first', () => {
    const same: Transaction[] = [
      { ...txns[0], id: 'first', date: '2026-12-10T10:00' },
      { ...txns[0], id: 'second', date: '2026-12-10T10:00' },
      { ...txns[0], id: 'third', date: '2026-12-10T10:00' },
    ];
    expect(ids(filterTransactions(same, EMPTY_FILTER))).toEqual(['third', 'second', 'first']);
  });

  test('search matches title or note, ignoring case', () => {
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, search: 'nike' }))).toEqual(['shoes']);
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, search: 'SALARY' }))).toEqual(['salary']);
  });

  test('credit shows card spending, card refunds and card bill payments', () => {
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, account: 'credit' }))).toEqual(['bill', 'shoes', 'refund']);
  });

  test('debit shows bank spending, bank income and card bill payments', () => {
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, account: 'debit' }))).toEqual(['bill', 'groceries', 'salary']);
  });

  test('filters by type', () => {
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, kind: 'income' }))).toEqual(['salary', 'refund']);
  });

  test('filters by category', () => {
    expect(ids(filterTransactions(txns, { ...EMPTY_FILTER, category: 'Shopping' }))).toEqual(['shoes', 'refund']);
  });

  test('date range includes the whole of both end days', () => {
    const list = filterTransactions(txns, { ...EMPTY_FILTER, from: '2026-12-02', to: '2026-12-03' });
    expect(ids(list)).toEqual(['shoes', 'groceries']);
  });
});

describe('listTotals', () => {
  test('adds up money out and money in for the shown list', () => {
    expect(listTotals(txns)).toEqual({ spent: 749900, received: 7550000, cardPaid: 1000000 });
  });
});
