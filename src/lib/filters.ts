import type { Account, Transaction, TxnKind } from './types';

export interface TxnFilter {
  search: string;
  account: 'all' | Account;
  kind: 'all' | TxnKind;
  category: string; // 'all' or a category name
  from: string; // '' or 'YYYY-MM-DD'
  to: string; // '' or 'YYYY-MM-DD'
}

export const EMPTY_FILTER: TxnFilter = {
  search: '',
  account: 'all',
  kind: 'all',
  category: 'all',
  from: '',
  to: '',
};

/** A card bill payment touches both: it leaves the bank and pays down the card. */
function touches(t: Transaction, account: Account): boolean {
  return t.kind === 'card_payment' || t.account === account;
}

/** Transactions matching every set filter, newest first. */
export function filterTransactions(txns: Transaction[], f: TxnFilter): Transaction[] {
  const q = f.search.trim().toLowerCase();
  return txns
    .map((t, index) => ({ t, index }))
    .filter(({ t }) => {
      if (q && !t.title.toLowerCase().includes(q) && !(t.note ?? '').toLowerCase().includes(q)) return false;
      if (f.account !== 'all' && !touches(t, f.account)) return false;
      if (f.kind !== 'all' && t.kind !== f.kind) return false;
      if (f.category !== 'all' && t.category !== f.category) return false;
      if (f.from && t.date < f.from) return false;
      if (f.to && t.date.slice(0, 10) > f.to) return false;
      return true;
    })
    // Newest first; for the same minute, the one added last first.
    .sort((a, b) => b.t.date.localeCompare(a.t.date) || b.index - a.index)
    .map(({ t }) => t);
}

export function listTotals(txns: Transaction[]): { spent: number; received: number; cardPaid: number } {
  let spent = 0;
  let received = 0;
  let cardPaid = 0;
  for (const t of txns) {
    if (t.kind === 'expense') spent += t.amount;
    else if (t.kind === 'income') received += t.amount;
    else cardPaid += t.amount;
  }
  return { spent, received, cardPaid };
}
