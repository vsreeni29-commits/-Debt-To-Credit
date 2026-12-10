import { dayLabel, timeLabel } from '../lib/display';
import type { Transaction } from '../lib/types';
import { Money } from './Money';

export function accountTag(t: { kind: Transaction['kind']; account: Transaction['account'] }) {
  if (t.kind === 'card_payment') return { label: 'Card bill', tone: 'neutral' };
  return t.account === 'debit' ? { label: 'Debit', tone: 'debit' } : { label: 'Credit', tone: 'credit' };
}

export function TxnRow({
  t,
  now,
  onOpen,
  showDay = false,
}: {
  t: Transaction;
  now: string;
  onOpen: (t: Transaction) => void;
  showDay?: boolean;
}) {
  const tag = accountTag(t);
  const incoming = t.kind === 'income';
  return (
    <li>
      <button type="button" className="row txn-row" onClick={() => onOpen(t)}>
        <span className="row-main">
          <span className="row-title">{t.title}</span>
          <span className="row-meta">
            <span>{t.category}</span>
            <span>{showDay ? `${dayLabel(t.date.slice(0, 10), now)}, ${timeLabel(t.date)}` : timeLabel(t.date)}</span>
            {t.recurringId && <span className="flag">Recurring</span>}
            {t.date > now && <span className="flag">Scheduled</span>}
          </span>
        </span>
        <span className="row-side">
          <span className={`row-amount ${incoming ? 'in' : 'out'} ${t.kind === 'card_payment' ? 'neutral' : ''}`}>
            <Money value={t.amount} sign={incoming ? '+' : '−'} />
          </span>
          <span className={`tag ${tag.tone}`}>{tag.label}</span>
        </span>
      </button>
    </li>
  );
}
