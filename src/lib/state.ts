import { newId } from './id';
import { postDueRecurring, resumeRule } from './recurring';
import { emptyData } from './storage';
import type { AppData, RecurringRule, Settings, Transaction } from './types';

export type Action =
  | { type: 'setup'; settings: Settings; recurring: RecurringRule[]; now: string }
  | { type: 'tick'; now: string }
  | { type: 'addTxn'; txn: Transaction }
  | { type: 'updateTxn'; txn: Transaction }
  | { type: 'deleteTxn'; id: string }
  | { type: 'saveRule'; rule: RecurringRule; now: string }
  | { type: 'deleteRule'; id: string }
  | { type: 'pauseRule'; id: string }
  | { type: 'resumeRule'; id: string; now: string }
  | { type: 'updateSettings'; settings: Settings }
  | { type: 'replaceAll'; data: AppData; now: string }
  | { type: 'eraseAll' };

/** Post any recurring payments that have come due. */
export function withDuePosted(data: AppData, now: string): AppData {
  const { rules, created } = postDueRecurring(data.recurring, now, newId);
  if (created.length === 0) return data;
  return { ...data, recurring: rules, transactions: [...data.transactions, ...created] };
}

export function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'setup':
      return withDuePosted({ ...data, settings: action.settings, recurring: action.recurring }, action.now);
    case 'tick':
      return withDuePosted(data, action.now);
    case 'addTxn':
      return { ...data, transactions: [...data.transactions, action.txn] };
    case 'updateTxn':
      return { ...data, transactions: data.transactions.map((t) => (t.id === action.txn.id ? action.txn : t)) };
    case 'deleteTxn':
      return { ...data, transactions: data.transactions.filter((t) => t.id !== action.id) };
    case 'saveRule': {
      const exists = data.recurring.some((r) => r.id === action.rule.id);
      const recurring = exists
        ? data.recurring.map((r) => (r.id === action.rule.id ? action.rule : r))
        : [...data.recurring, action.rule];
      return withDuePosted({ ...data, recurring }, action.now);
    }
    case 'deleteRule':
      return { ...data, recurring: data.recurring.filter((r) => r.id !== action.id) };
    case 'pauseRule':
      return { ...data, recurring: data.recurring.map((r) => (r.id === action.id ? { ...r, active: false } : r)) };
    case 'resumeRule':
      return {
        ...data,
        recurring: data.recurring.map((r) => (r.id === action.id ? resumeRule(r, action.now) : r)),
      };
    case 'updateSettings':
      return { ...data, settings: action.settings };
    case 'replaceAll':
      return withDuePosted(action.data, action.now);
    case 'eraseAll':
      return emptyData();
  }
}
