import { Money } from '../components/Money';
import { TxnRow, accountTag } from '../components/TxnRow';
import { dayLabel, monthName, shortDate } from '../lib/display';
import { addDays } from '../lib/dates';
import { filterTransactions, EMPTY_FILTER } from '../lib/filters';
import { computeBalances, monthSummary } from '../lib/ledger';
import { safeToSpend, upcomingPayments } from '../lib/recurring';
import type { Transaction } from '../lib/types';
import { useSettings, useStore } from '../store';

function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function Home({
  onOpenTxn,
  onPayCard,
  onSeeAll,
  onGoRecurring,
}: {
  onOpenTxn: (t: Transaction) => void;
  onPayCard: (owed: number) => void;
  onSeeAll: () => void;
  onGoRecurring: () => void;
}) {
  const { data, now } = useStore();
  const settings = useSettings();
  const b = computeBalances(settings, data.transactions, now);
  const month = now.slice(0, 7);
  const thisMonth = monthSummary(data.transactions, month, now);
  const lastMonth = monthSummary(data.transactions, previousMonth(month), now);
  const safe = safeToSpend(b.balance, data.recurring, now);
  const upcoming = upcomingPayments(data.recurring, now, addDays(now, 31)).slice(0, 5);
  const recent = filterTransactions(data.transactions, EMPTY_FILTER).filter((t) => t.date <= now).slice(0, 5);
  const hasCard = settings.creditLimit > 0 || b.creditUsed > 0;

  const ownShare = thisMonth.creditShare === null ? null : 1 - thisMonth.creditShare;
  const ownPct = ownShare === null ? null : Math.round(ownShare * 100);
  const lastOwnPct = lastMonth.creditShare === null ? null : Math.round((1 - lastMonth.creditShare) * 100);
  const usedPct = settings.creditLimit > 0 ? Math.min(100, Math.max(0, (b.creditUsed / settings.creditLimit) * 100)) : 0;

  return (
    <main className="screen home">
      <section className="balance" aria-labelledby="balance-label">
        <h1 id="balance-label" className="balance-label">Available balance</h1>
        <p className={`balance-value ${b.balance < 0 ? 'negative' : ''}`}>
          <Money value={b.balance} />
        </p>
        <p className="balance-note">
          {safe.dueTotal > 0 ? (
            <>
              <Money value={safe.safe} /> left after <Money value={safe.dueTotal} /> in bills due{' '}
              {safe.payday ? `before salary on ${shortDate(safe.payday, now)}` : 'in the next 30 days'}.
            </>
          ) : safe.payday ? (
            <>No bank payments due before salary on {shortDate(safe.payday, now)}.</>
          ) : (
            <>No bank payments due in the next 30 days.</>
          )}
        </p>
      </section>

      {hasCard && (
        <section className="card-visual" aria-labelledby="card-label">
          <div className="card-top">
            <h2 id="card-label">Credit card</h2>
            <button type="button" className="button on-card" onClick={() => onPayCard(Math.max(b.creditUsed, 0))}>
              Pay card bill
            </button>
          </div>
          <p className="card-available-label">Available credit</p>
          <p className={`card-available ${b.availableCredit < 0 ? 'over' : ''}`}>
            <Money value={b.availableCredit} />
          </p>
          <div
            className="card-meter"
            role="meter"
            aria-label="Credit used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(usedPct)}
          >
            <span style={{ width: `${usedPct}%` }} />
          </div>
          <p className="card-foot">
            <span>
              Owed <Money value={Math.max(b.creditUsed, 0)} />
            </span>
            <span>
              Limit <Money value={settings.creditLimit} />
            </span>
          </p>
        </section>
      )}

      <section className="own-money" aria-labelledby="month-label">
        <h2 id="month-label">{monthName(month)} so far</h2>
        {ownPct === null ? (
          <p className="own-sentence">No spending yet this month.</p>
        ) : (
          <>
            <div className="split-bar" aria-hidden="true">
              <span className="own" style={{ flexGrow: thisMonth.debitSpent }} />
              <span className="borrowed" style={{ flexGrow: thisMonth.creditSpent }} />
            </div>
            <p className="own-sentence">
              {ownPct === 100
                ? 'All of your spending came from your own money.'
                : `${ownPct}% of your spending came from your own money.`}
            </p>
            <dl className="split-legend">
              <div className="debit">
                <dt>Own money (debit)</dt>
                <dd>
                  <Money value={thisMonth.debitSpent} />
                </dd>
              </div>
              <div className="credit">
                <dt>Borrowed (credit)</dt>
                <dd>
                  <Money value={thisMonth.creditSpent} />
                </dd>
              </div>
            </dl>
          </>
        )}
        <p className="goal-line">
          Goal: 100% own money.
          {lastOwnPct !== null && ` Last month you were at ${lastOwnPct}%.`}
        </p>
      </section>

      <section className="list-section" aria-labelledby="upcoming-label">
        <div className="section-head">
          <h2 id="upcoming-label">Coming up</h2>
          <button type="button" className="link" onClick={onGoRecurring}>
            Recurring
          </button>
        </div>
        {upcoming.length === 0 ? (
          <p className="empty">
            Nothing scheduled in the next month. Add your EMIs, rent and bills under Recurring and they’ll be
            deducted on their dates.
          </p>
        ) : (
          <ul className="rows">
            {upcoming.map((o) => {
              const tag = accountTag(o);
              return (
                <li key={`${o.ruleId}-${o.date}`} className="row static">
                  <span className="row-main">
                    <span className="row-title">{o.title}</span>
                    <span className="row-meta">
                      <span>{dayLabel(o.date.slice(0, 10), now)}</span>
                    </span>
                  </span>
                  <span className="row-side">
                    <span className={`row-amount ${o.kind === 'income' ? 'in' : 'out'}`}>
                      <Money value={o.amount} sign={o.kind === 'income' ? '+' : '−'} />
                    </span>
                    <span className={`tag ${tag.tone}`}>{tag.label}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="list-section" aria-labelledby="recent-label">
        <div className="section-head">
          <h2 id="recent-label">Recent</h2>
          {recent.length > 0 && (
            <button type="button" className="link" onClick={onSeeAll}>
              All transactions
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="empty">No transactions yet. Tap + to add what you spent today.</p>
        ) : (
          <ul className="rows">
            {recent.map((t) => (
              <TxnRow key={t.id} t={t} now={now} onOpen={onOpenTxn} showDay />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
