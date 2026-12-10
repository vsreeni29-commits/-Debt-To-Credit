import { parseLocal, toLocalDateTime } from './dates';
import type { RecurringRule, Settings } from './types';

export const DEFAULT_CATEGORIES = [
  'Food & Dining',
  'Groceries',
  'Rent',
  'EMI & Loans',
  'Bills & Utilities',
  'Transport',
  'Fuel',
  'Shopping',
  'Health',
  'Entertainment',
  'Subscriptions',
  'Education',
  'Travel',
  'Family',
  'Investments',
  'Salary',
  'Other income',
  'Card payment',
  'Other',
];

/** The next time it is `day` of a month at `time`, strictly after `now`. Short months clamp. */
export function nextDayOfMonth(now: string, day: number, time: string): string {
  const n = parseLocal(now);
  const [hh, mm] = time.split(':').map(Number);
  for (let offset = 0; offset < 3; offset++) {
    const year = n.getFullYear();
    const month = n.getMonth() + offset;
    const last = new Date(year, month + 1, 0).getDate();
    const candidate = toLocalDateTime(new Date(year, month, Math.min(day, last), hh, mm));
    if (candidate > now) return candidate;
  }
  throw new Error('unreachable');
}

export interface SetupInput {
  currency: string;
  /** Monthly take-home salary (minor units). 0 = don't track salary. */
  salary: number;
  /** Day of month salary arrives. */
  payday: number;
  /** Bank balance today. */
  balance: number;
  creditLimit: number;
  /** Already owed on the card today. */
  creditUsed: number;
}

export function buildSetup(
  input: SetupInput,
  now: string,
  newId: () => string,
): { settings: Settings; recurring: RecurringRule[] } {
  const settings: Settings = {
    currency: input.currency,
    openingBalance: input.balance,
    creditLimit: input.creditLimit,
    openingCreditUsed: input.creditUsed,
    categories: [...DEFAULT_CATEGORIES],
  };
  const recurring: RecurringRule[] =
    input.salary > 0
      ? [
          {
            id: newId(),
            title: 'Salary',
            amount: input.salary,
            kind: 'income',
            account: 'debit',
            category: 'Salary',
            frequency: 'monthly',
            anchorDay: input.payday,
            nextDue: nextDayOfMonth(now, input.payday, '09:00'),
            remaining: null,
            active: true,
          },
        ]
      : [];
  return { settings, recurring };
}
