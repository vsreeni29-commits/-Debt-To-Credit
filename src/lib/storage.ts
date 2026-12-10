import type { AppData, RecurringRule, Settings, Transaction } from './types';

const KEY = 'debt-to-credit:data';
const CORRUPT_KEY = 'debt-to-credit:data-corrupt';

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

export function emptyData(): AppData {
  return { version: 1, settings: null, transactions: [], recurring: [] };
}

const KINDS = ['expense', 'income', 'card_payment'];
const ACCOUNTS = ['debit', 'credit'];
const FREQUENCIES = ['monthly', 'weekly', 'yearly'];
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isAmount = (v: unknown) => Number.isInteger(v) && (v as number) > 0;
const isMinor = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
const isText = (v: unknown) => typeof v === 'string';

function validSettings(s: unknown): s is Settings {
  return (
    isObj(s) &&
    isText(s.currency) &&
    Number.isInteger(s.openingBalance) &&
    isMinor(s.creditLimit) &&
    isMinor(s.openingCreditUsed) &&
    Array.isArray(s.categories) &&
    s.categories.every(isText)
  );
}

function validTxn(t: unknown): t is Transaction {
  return (
    isObj(t) &&
    isText(t.id) &&
    isText(t.title) &&
    isAmount(t.amount) &&
    KINDS.includes(t.kind as string) &&
    ACCOUNTS.includes(t.account as string) &&
    isText(t.category) &&
    isText(t.date) &&
    DATE_TIME.test(t.date as string)
  );
}

function validRule(r: unknown): r is RecurringRule {
  return (
    isObj(r) &&
    isText(r.id) &&
    isText(r.title) &&
    isAmount(r.amount) &&
    KINDS.includes(r.kind as string) &&
    ACCOUNTS.includes(r.account as string) &&
    isText(r.category) &&
    FREQUENCIES.includes(r.frequency as string) &&
    Number.isInteger(r.anchorDay) &&
    (r.anchorDay as number) >= 1 &&
    (r.anchorDay as number) <= 31 &&
    isText(r.nextDue) &&
    DATE_TIME.test(r.nextDue as string) &&
    (r.remaining === null || isMinor(r.remaining)) &&
    typeof r.active === 'boolean'
  );
}

function validate(value: unknown): AppData | null {
  if (!isObj(value) || value.version !== 1) return null;
  if (value.settings !== null && !validSettings(value.settings)) return null;
  if (!Array.isArray(value.transactions) || !value.transactions.every(validTxn)) return null;
  if (!Array.isArray(value.recurring) || !value.recurring.every(validRule)) return null;
  return value as unknown as AppData;
}

export function serializeBackup(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function parseBackup(text: string): { ok: true; data: AppData } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not a Debt to Credit backup (it is not valid JSON).' };
  }
  const data = validate(parsed);
  if (!data) return { ok: false, error: 'This file is not a Debt to Credit backup, or it is damaged.' };
  return { ok: true, data };
}

/** Load saved data. Damaged data is set aside under another key rather than lost. */
export function loadData(storage: KeyValueStore): AppData {
  const raw = storage.getItem(KEY);
  if (raw === null) return emptyData();
  const result = parseBackup(raw);
  if (result.ok) return result.data;
  storage.setItem(CORRUPT_KEY, raw);
  return emptyData();
}

export function saveData(storage: KeyValueStore, data: AppData): void {
  storage.setItem(KEY, JSON.stringify(data));
}
