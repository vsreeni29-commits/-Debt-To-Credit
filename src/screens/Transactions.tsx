import { useMemo, useState } from 'react';
import { SearchIcon } from '../components/Icons';
import { Money } from '../components/Money';
import { Segmented } from '../components/Segmented';
import { TxnRow } from '../components/TxnRow';
import { addDays } from '../lib/dates';
import { dayLabel } from '../lib/display';
import { EMPTY_FILTER, filterTransactions, listTotals, type TxnFilter } from '../lib/filters';
import type { Transaction } from '../lib/types';
import { useSettings, useStore } from '../store';

type Period = 'all' | 'this' | 'last' | 'custom';

function monthRange(now: string, offset: 0 | -1): { from: string; to: string } {
  const [y, m] = now.slice(0, 7).split('-').map(Number);
  const first = new Date(y, m - 1 + offset, 1);
  const last = new Date(y, m + offset, 0);
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { from: iso(first), to: iso(last) };
}

export function Transactions({ onOpenTxn }: { onOpenTxn: (t: Transaction) => void }) {
  const { data, now } = useStore();
  const settings = useSettings();
  const [filter, setFilter] = useState<TxnFilter>(EMPTY_FILTER);
  const [period, setPeriod] = useState<Period>('all');
  const [custom, setCustom] = useState({ from: addDays(now, -30).slice(0, 10), to: now.slice(0, 10) });

  const effective: TxnFilter = useMemo(() => {
    if (period === 'this') return { ...filter, ...monthRange(now, 0) };
    if (period === 'last') return { ...filter, ...monthRange(now, -1) };
    if (period === 'custom') return { ...filter, ...custom };
    return { ...filter, from: '', to: '' };
  }, [filter, period, custom, now]);

  const list = useMemo(() => filterTransactions(data.transactions, effective), [data.transactions, effective]);
  const totals = listTotals(list);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of list) {
      const day = t.date.slice(0, 10);
      map.set(day, [...(map.get(day) ?? []), t]);
    }
    return [...map.entries()];
  }, [list]);

  const categories = useMemo(() => {
    const used = new Set(data.transactions.map((t) => t.category));
    return [...new Set([...settings.categories.filter((c) => used.has(c)), ...used])];
  }, [data.transactions, settings.categories]);

  const isFiltered =
    filter.search !== '' || filter.account !== 'all' || filter.kind !== 'all' || filter.category !== 'all' || period !== 'all';

  const clear = () => {
    setFilter(EMPTY_FILTER);
    setPeriod('all');
  };

  return (
    <main className="screen">
      <h1 className="screen-title">Transactions</h1>

      <div className="filters">
        <label className="search">
          <SearchIcon />
          <span className="visually-hidden">Search transactions</span>
          <input
            type="search"
            placeholder="Search by title or note"
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
          />
        </label>

        <Segmented
          label="Debit or credit"
          value={filter.account}
          onChange={(account) => setFilter({ ...filter, account })}
          options={[
            { value: 'all', label: 'All' },
            { value: 'debit', label: 'Debit', tone: 'debit' },
            { value: 'credit', label: 'Credit', tone: 'credit' },
          ]}
        />

        <div className="filter-selects">
          <label className="field compact">
            <span className="field-label">Type</span>
            <select value={filter.kind} onChange={(e) => setFilter({ ...filter, kind: e.target.value as TxnFilter['kind'] })}>
              <option value="all">All types</option>
              <option value="expense">Expenses</option>
              <option value="income">Income</option>
              <option value="card_payment">Card bills</option>
            </select>
          </label>
          <label className="field compact">
            <span className="field-label">Category</span>
            <select value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field compact">
            <span className="field-label">When</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
              <option value="all">All time</option>
              <option value="this">This month</option>
              <option value="last">Last month</option>
              <option value="custom">Pick dates</option>
            </select>
          </label>
        </div>

        {period === 'custom' && (
          <div className="filter-selects two">
            <label className="field compact">
              <span className="field-label">From</span>
              <input type="date" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
            </label>
            <label className="field compact">
              <span className="field-label">To</span>
              <input type="date" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
            </label>
          </div>
        )}
      </div>

      {list.length > 0 && (
        <dl className="totals" aria-label="Totals for this list">
          <div>
            <dt>Spent</dt>
            <dd>
              <Money value={totals.spent} />
            </dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>
              <Money value={totals.received} />
            </dd>
          </div>
          <div>
            <dt>Card bills paid</dt>
            <dd>
              <Money value={totals.cardPaid} />
            </dd>
          </div>
        </dl>
      )}

      {list.length === 0 ? (
        <div className="empty-block">
          {data.transactions.length === 0 ? (
            <p className="empty">No transactions yet. Tap + to add your first one.</p>
          ) : (
            <>
              <p className="empty">No transactions match these filters.</p>
              {isFiltered && (
                <button type="button" className="button" onClick={clear}>
                  Clear filters
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        groups.map(([day, txns]) => (
          <section key={day} className="day-group" aria-label={dayLabel(day, now)}>
            <h2 className="day-heading">{dayLabel(day, now)}</h2>
            <ul className="rows">
              {txns.map((t) => (
                <TxnRow key={t.id} t={t} now={now} onOpen={onOpenTxn} />
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
