import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { HomeIcon, ListIcon, PlusIcon, RepeatIcon, SettingsIcon } from './components/Icons';
import { RuleSheet } from './components/RuleSheet';
import { TxnSheet, type TxnPreset } from './components/TxnSheet';
import type { RecurringRule, Transaction } from './lib/types';
import { exitApp, onBackButton } from './platform';
import { Home } from './screens/Home';
import { Recurring } from './screens/Recurring';
import { Settings } from './screens/Settings';
import { Setup } from './screens/Setup';
import { Transactions } from './screens/Transactions';
import { useStore } from './store';

type Tab = 'home' | 'transactions' | 'recurring' | 'settings';

type SheetState =
  | { type: 'txn'; editing?: Transaction; preset?: TxnPreset }
  | { type: 'rule'; editing?: RecurringRule }
  | null;

const TABS: { id: Tab; label: string; Icon: ComponentType }[] = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'transactions', label: 'Transactions', Icon: ListIcon },
  { id: 'recurring', label: 'Recurring', Icon: RepeatIcon },
  { id: 'settings', label: 'Settings', Icon: SettingsIcon },
];

export function App() {
  const { data } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [sheet, setSheet] = useState<SheetState>(null);
  const closeSheet = useCallback(() => setSheet(null), []);

  // Android back button: close the open sheet, then go home, then leave the app.
  const latest = useRef({ sheet, tab });
  latest.current = { sheet, tab };
  useEffect(
    () =>
      onBackButton(() => {
        if (latest.current.sheet) setSheet(null);
        else if (latest.current.tab !== 'home') setTab('home');
        else void exitApp();
      }),
    [],
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  if (!data.settings) return <Setup />;

  const openTxn = (t: Transaction) => setSheet({ type: 'txn', editing: t });

  return (
    <div className="app">
      {tab === 'home' && (
        <Home
          onOpenTxn={openTxn}
          onPayCard={(owed) =>
            setSheet({ type: 'txn', preset: { kind: 'card_payment', amount: owed || undefined, title: 'Credit card bill' } })
          }
          onSeeAll={() => setTab('transactions')}
          onGoRecurring={() => setTab('recurring')}
        />
      )}
      {tab === 'transactions' && <Transactions onOpenTxn={openTxn} />}
      {tab === 'recurring' && (
        <Recurring onOpen={(r) => setSheet({ type: 'rule', editing: r })} onAdd={() => setSheet({ type: 'rule' })} />
      )}
      {tab === 'settings' && <Settings />}

      <nav className="tabbar" aria-label="Main">
        {TABS.slice(0, 2).map(({ id, label, Icon }) => (
          <button key={id} type="button" className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
        <button type="button" className="tab add" onClick={() => setSheet({ type: 'txn' })} aria-label="Add transaction">
          <PlusIcon />
        </button>
        {TABS.slice(2).map(({ id, label, Icon }) => (
          <button key={id} type="button" className="tab" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {sheet?.type === 'txn' && <TxnSheet editing={sheet.editing} preset={sheet.preset} onClose={closeSheet} />}
      {sheet?.type === 'rule' && <RuleSheet editing={sheet.editing} onClose={closeSheet} />}
    </div>
  );
}
