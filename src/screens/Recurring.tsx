import { Money } from '../components/Money';
import { accountTag } from '../components/TxnRow';
import { repeatsLabel, shortDate, timeLabel } from '../lib/display';
import { monthlyCommitment } from '../lib/recurring';
import type { RecurringRule } from '../lib/types';
import { useStore } from '../store';

function RuleRow({ r, onOpen }: { r: RecurringRule; onOpen: (r: RecurringRule) => void }) {
  const { dispatch, now } = useStore();
  const tag = accountTag(r);
  const finished = r.remaining === 0;
  return (
    <li className="rule">
      <button type="button" className="row rule-row" onClick={() => onOpen(r)}>
        <span className="row-main">
          <span className="row-title">{r.title}</span>
          <span className="row-meta">
            <span>{repeatsLabel(r.frequency, r.nextDue, r.anchorDay)}</span>
          </span>
          <span className="row-meta">
            {finished ? (
              <span>All payments done</span>
            ) : r.active ? (
              <span>
                Next {shortDate(r.nextDue, now)}, {timeLabel(r.nextDue)}
              </span>
            ) : (
              <span>Paused</span>
            )}
            {r.remaining !== null && r.remaining > 0 && (
              <span>{r.remaining === 1 ? 'Last payment' : `${r.remaining} payments left`}</span>
            )}
          </span>
        </span>
        <span className="row-side">
          <span className={`row-amount ${r.kind === 'income' ? 'in' : 'out'}`}>
            <Money value={r.amount} sign={r.kind === 'income' ? '+' : '−'} />
          </span>
          <span className={`tag ${tag.tone}`}>{tag.label}</span>
        </span>
      </button>
      {!finished && (
        <button
          type="button"
          className="button small"
          onClick={() =>
            dispatch(r.active ? { type: 'pauseRule', id: r.id } : { type: 'resumeRule', id: r.id, now })
          }
        >
          {r.active ? 'Pause' : 'Resume'}
        </button>
      )}
    </li>
  );
}

export function Recurring({ onOpen, onAdd }: { onOpen: (r: RecurringRule) => void; onAdd: () => void }) {
  const { data } = useStore();
  const rules = [...data.recurring].sort((a, b) => a.nextDue.localeCompare(b.nextDue));
  const current = rules.filter((r) => r.remaining !== 0);
  const finished = rules.filter((r) => r.remaining === 0);
  const commitment = monthlyCommitment(data.recurring);

  return (
    <main className="screen">
      <h1 className="screen-title">Recurring payments</h1>
      <p className="lede">
        EMIs, loans, rent, subscriptions and salary. Each one is added to your transactions automatically when it’s due.
      </p>

      {commitment.outflow > 0 && (
        <dl className="totals">
          <div>
            <dt>Goes out each month</dt>
            <dd>
              <Money value={commitment.outflow} />
            </dd>
          </div>
          {commitment.income > 0 && (
            <div>
              <dt>Comes in each month</dt>
              <dd>
                <Money value={commitment.income} />
              </dd>
            </div>
          )}
          {commitment.income > 0 && (
            <div>
              <dt>Share of income</dt>
              <dd>{Math.round((commitment.outflow / commitment.income) * 100)}%</dd>
            </div>
          )}
        </dl>
      )}

      <button type="button" className="button primary wide" onClick={onAdd}>
        Add recurring payment
      </button>

      {current.length === 0 ? (
        <p className="empty">
          Nothing here yet. Add your home loan, car EMI, rent or phone bill and pick the date it goes out.
        </p>
      ) : (
        <ul className="rows rules">
          {current.map((r) => (
            <RuleRow key={r.id} r={r} onOpen={onOpen} />
          ))}
        </ul>
      )}

      {finished.length > 0 && (
        <section className="list-section">
          <h2 className="day-heading">Finished</h2>
          <ul className="rows rules">
            {finished.map((r) => (
              <RuleRow key={r.id} r={r} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
