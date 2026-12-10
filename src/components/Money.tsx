import { formatMoney } from '../lib/money';
import { useSettings } from '../store';

/** Formatted amount in the user's currency. */
export function Money({ value, sign }: { value: number; sign?: '+' | '−' }) {
  const { currency } = useSettings();
  return (
    <span className="money">
      {sign}
      {formatMoney(value, currency)}
    </span>
  );
}

export function useMoney() {
  const { currency } = useSettings();
  return (value: number) => formatMoney(value, currency);
}
