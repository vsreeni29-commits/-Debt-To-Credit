import { describe, expect, test } from 'vitest';
import { emptyData, loadData, parseBackup, saveData, serializeBackup } from './storage';
import type { AppData } from './types';

const sample: AppData = {
  version: 1,
  settings: { currency: 'INR', openingBalance: 5000000, creditLimit: 10000000, openingCreditUsed: 0, categories: ['Food'] },
  transactions: [
    { id: 't1', title: 'Lunch', amount: 25000, kind: 'expense', account: 'debit', category: 'Food', date: '2026-12-01T13:00' },
  ],
  recurring: [
    {
      id: 'r1', title: 'Rent', amount: 2000000, kind: 'expense', account: 'debit', category: 'Rent',
      frequency: 'monthly', anchorDay: 1, nextDue: '2027-01-01T09:00', remaining: null, active: true,
    },
  ],
};

function memoryStorage(initial?: string) {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set('debt-to-credit:data', initial);
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
  return Object.assign(storage, { map });
}

describe('backup files', () => {
  test('an exported backup imports back to the same data', () => {
    const result = parseBackup(serializeBackup(sample));
    expect(result).toEqual({ ok: true, data: sample });
  });

  test('rejects text that is not JSON', () => {
    expect(parseBackup('hello').ok).toBe(false);
  });

  test('rejects JSON that is not a backup', () => {
    expect(parseBackup(JSON.stringify({ name: 'something else' })).ok).toBe(false);
  });

  test('rejects a backup with a broken transaction amount', () => {
    const bad = { ...sample, transactions: [{ ...sample.transactions[0], amount: -5 }] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });

  test('rejects a backup with an unknown transaction type', () => {
    const bad = { ...sample, transactions: [{ ...sample.transactions[0], kind: 'gift' }] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});

describe('device storage', () => {
  test('starts empty on first launch', () => {
    expect(loadData(memoryStorage())).toEqual(emptyData());
  });

  test('saved data loads back', () => {
    const storage = memoryStorage();
    saveData(storage, sample);
    expect(loadData(storage)).toEqual(sample);
  });

  test('corrupt saved data does not crash the app', () => {
    expect(loadData(memoryStorage('{not json'))).toEqual(emptyData());
  });

  test('corrupt saved data is kept aside instead of being overwritten', () => {
    const storage = memoryStorage('{not json');
    loadData(storage);
    expect(storage.map.get('debt-to-credit:data-corrupt')).toBe('{not json');
  });
});
