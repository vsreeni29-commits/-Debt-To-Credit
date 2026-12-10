import { addDays, nextOccurrence } from './dates';
import type { RecurringRule, Transaction, TxnKind, Account } from './types';

/** Upper bound on posts per rule per run, so a bad date can never loop forever. */
const MAX_CATCH_UP = 1000;

/**
 * Turn every recurring payment whose due time has passed into a real
 * transaction, catching up on anything missed while the app was closed.
 */
export function postDueRecurring(
  rules: RecurringRule[],
  now: string,
  newId: () => string,
): { rules: RecurringRule[]; created: Transaction[] } {
  const created: Transaction[] = [];
  const updated = rules.map((rule) => {
    if (!rule.active) return rule;
    let { nextDue, remaining } = rule;
    let posted = 0;
    while (nextDue <= now && (remaining === null || remaining > 0) && posted < MAX_CATCH_UP) {
      created.push({
        id: newId(),
        title: rule.title,
        amount: rule.amount,
        kind: rule.kind,
        account: rule.account,
        category: rule.category,
        date: nextDue,
        note: rule.note,
        recurringId: rule.id,
      });
      posted++;
      nextDue = nextOccurrence(nextDue, rule.frequency, rule.anchorDay);
      if (remaining !== null) remaining--;
    }
    if (posted === 0) return rule;
    return { ...rule, nextDue, remaining, active: remaining === null || remaining > 0 };
  });
  return { rules: updated, created };
}

export interface Occurrence {
  ruleId: string;
  title: string;
  amount: number;
  kind: TxnKind;
  account: Account;
  category: string;
  date: string;
}

/** Payments that will be posted after `now`, up to and including `until`, soonest first. */
export function upcomingPayments(rules: RecurringRule[], now: string, until: string): Occurrence[] {
  const list: Occurrence[] = [];
  for (const rule of rules) {
    if (!rule.active) continue;
    let date = rule.nextDue;
    let remaining = rule.remaining;
    let guard = 0;
    while (date <= until && (remaining === null || remaining > 0) && guard++ < MAX_CATCH_UP) {
      if (date > now) {
        list.push({
          ruleId: rule.id,
          title: rule.title,
          amount: rule.amount,
          kind: rule.kind,
          account: rule.account,
          category: rule.category,
          date,
        });
      }
      date = nextOccurrence(date, rule.frequency, rule.anchorDay);
      if (remaining !== null) remaining--;
    }
  }
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

/** Does this payment take money out of the bank? */
function leavesBank(o: Occurrence): boolean {
  return o.kind === 'card_payment' || (o.kind === 'expense' && o.account === 'debit');
}

/**
 * What's left of the balance after the bank payments already committed
 * before the next salary (or the next 30 days if no salary is set up).
 */
export function safeToSpend(
  balance: number,
  rules: RecurringRule[],
  now: string,
): { payday: string | null; dueTotal: number; safe: number } {
  const ahead = upcomingPayments(rules, now, addDays(now, 62));
  const payday = ahead.find((o) => o.kind === 'income' && o.account === 'debit')?.date ?? null;
  const until = payday ?? addDays(now, 30);
  const dueTotal = ahead
    .filter((o) => o.date < until && leavesBank(o))
    .reduce((sum, o) => sum + o.amount, 0);
  return { payday, dueTotal, safe: balance - dueTotal };
}

/** Turn a paused payment back on. Payments missed while paused are skipped, not posted. */
export function resumeRule(rule: RecurringRule, now: string): RecurringRule {
  let nextDue = rule.nextDue;
  let guard = 0;
  while (nextDue <= now && guard++ < MAX_CATCH_UP) {
    nextDue = nextOccurrence(nextDue, rule.frequency, rule.anchorDay);
  }
  return { ...rule, nextDue, active: true };
}

const PER_MONTH = { monthly: 1, weekly: 52 / 12, yearly: 1 / 12 } as const;

/** Average amount per month that active recurring payments move out of and into your money. */
export function monthlyCommitment(rules: RecurringRule[]): { outflow: number; income: number } {
  let outflow = 0;
  let income = 0;
  for (const r of rules) {
    if (!r.active) continue;
    const perMonth = r.amount * PER_MONTH[r.frequency];
    if (r.kind === 'income') income += perMonth;
    else outflow += perMonth;
  }
  return { outflow: Math.round(outflow), income: Math.round(income) };
}
