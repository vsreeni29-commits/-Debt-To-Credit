import type { Frequency } from './dates';

/** Which money the transaction touches: your bank (debit card / UPI / cash) or your credit card. */
export type Account = 'debit' | 'credit';

/**
 * expense       money spent (from bank, or charged to the credit card)
 * income        money received (salary into bank, or a refund onto the card)
 * card_payment  paying the credit card bill from the bank
 */
export type TxnKind = 'expense' | 'income' | 'card_payment';

export interface Transaction {
  id: string;
  title: string;
  /** Minor units (paise), always positive. Direction comes from `kind`. */
  amount: number;
  kind: TxnKind;
  account: Account;
  category: string;
  /** Local "YYYY-MM-DDTHH:mm". */
  date: string;
  note?: string;
  /** Set when this transaction was posted automatically by a recurring payment. */
  recurringId?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  amount: number;
  kind: TxnKind;
  account: Account;
  category: string;
  frequency: Frequency;
  /** Day of month the payment belongs to (1–31). */
  anchorDay: number;
  /** When the next payment will be posted, local "YYYY-MM-DDTHH:mm". */
  nextDue: string;
  /** Payments left (e.g. EMIs remaining). null = keeps going until you stop it. */
  remaining: number | null;
  active: boolean;
  note?: string;
}

export interface Settings {
  currency: string;
  /** Bank balance when you started tracking. */
  openingBalance: number;
  creditLimit: number;
  /** Amount already owed on the card when you started tracking. */
  openingCreditUsed: number;
  categories: string[];
}

export interface AppData {
  version: 1;
  settings: Settings | null;
  transactions: Transaction[];
  recurring: RecurringRule[];
}
