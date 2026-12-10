import type { Settings, Transaction } from './types';

export interface Balances {
  /** Money in the bank right now — the ledger / available balance. */
  balance: number;
  /** Amount owed on the credit card. */
  creditUsed: number;
  /** Credit limit minus what's owed. Negative means over the limit. */
  availableCredit: number;
  creditLimit: number;
}

/** How a single transaction moves the bank balance and the card's owed amount. */
export function effectOf(t: Transaction): { balance: number; creditUsed: number } {
  switch (t.kind) {
    case 'expense':
      return t.account === 'debit'
        ? { balance: -t.amount, creditUsed: 0 }
        : { balance: 0, creditUsed: t.amount };
    case 'income':
      return t.account === 'debit'
        ? { balance: t.amount, creditUsed: 0 }
        : { balance: 0, creditUsed: -t.amount };
    case 'card_payment':
      return { balance: -t.amount, creditUsed: -t.amount };
  }
}

/** Balances as of `now`. Transactions dated later are scheduled and don't count yet. */
export function computeBalances(settings: Settings, txns: Transaction[], now: string): Balances {
  let balance = settings.openingBalance;
  let creditUsed = settings.openingCreditUsed;
  for (const t of txns) {
    if (t.date > now) continue;
    const e = effectOf(t);
    balance += e.balance;
    creditUsed += e.creditUsed;
  }
  return {
    balance,
    creditUsed,
    availableCredit: settings.creditLimit - creditUsed,
    creditLimit: settings.creditLimit,
  };
}

export interface MonthSummary {
  debitSpent: number;
  creditSpent: number;
  totalSpent: number;
  income: number;
  cardPaid: number;
  /** Fraction of spending that went on the credit card (0–1), or null if nothing was spent. */
  creditShare: number | null;
}

/** Totals for one month ("YYYY-MM"), counting only transactions up to `now`. */
export function monthSummary(txns: Transaction[], month: string, now: string): MonthSummary {
  let debitSpent = 0;
  let creditSpent = 0;
  let income = 0;
  let cardPaid = 0;
  for (const t of txns) {
    if (t.date > now || !t.date.startsWith(month)) continue;
    if (t.kind === 'expense') {
      if (t.account === 'debit') debitSpent += t.amount;
      else creditSpent += t.amount;
    } else if (t.kind === 'income') {
      income += t.amount;
    } else {
      cardPaid += t.amount;
    }
  }
  const totalSpent = debitSpent + creditSpent;
  return {
    debitSpent,
    creditSpent,
    totalSpent,
    income,
    cardPaid,
    creditShare: totalSpent === 0 ? null : creditSpent / totalSpent,
  };
}
