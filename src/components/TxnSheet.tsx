import { useMemo, useState, type FormEvent } from 'react';
import { computeBalances } from '../lib/ledger';
import { newId } from '../lib/id';
import { amountToInput, parseAmount } from '../lib/money';
import type { Account, Transaction, TxnKind } from '../lib/types';
import { currentTime, useSettings, useStore } from '../store';
import { useMoney } from './Money';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

const DEFAULT_CATEGORY: Record<TxnKind, string> = {
  expense: 'Food & Dining',
  income: 'Salary',
  card_payment: 'Card payment',
};

export interface TxnPreset {
  kind?: TxnKind;
  account?: Account;
  amount?: number;
  title?: string;
}

export function TxnSheet({
  editing,
  preset,
  onClose,
}: {
  editing?: Transaction;
  preset?: TxnPreset;
  onClose: () => void;
}) {
  const { data, dispatch, now } = useStore();
  const settings = useSettings();
  const money = useMoney();

  const [kind, setKind] = useState<TxnKind>(editing?.kind ?? preset?.kind ?? 'expense');
  const [account, setAccount] = useState<Account>(editing?.account ?? preset?.account ?? 'debit');
  const [amount, setAmount] = useState(
    editing ? amountToInput(editing.amount) : preset?.amount ? amountToInput(preset.amount) : '',
  );
  const [title, setTitle] = useState(editing?.title ?? preset?.title ?? '');
  const [category, setCategory] = useState(
    editing?.category ?? DEFAULT_CATEGORY[preset?.kind ?? 'expense'],
  );
  const [categoryTouched, setCategoryTouched] = useState(Boolean(editing));
  const [date, setDate] = useState(editing?.date ?? currentTime());
  const [note, setNote] = useState(editing?.note ?? '');
  const [errors, setErrors] = useState<{ amount?: string; title?: string; date?: string }>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const categories = useMemo(() => {
    const list = [...settings.categories];
    if (category && !list.includes(category)) list.unshift(category);
    return list;
  }, [settings.categories, category]);

  const changeKind = (k: TxnKind) => {
    setKind(k);
    if (!categoryTouched) setCategory(DEFAULT_CATEGORY[k]);
    if (k === 'card_payment') setAccount('debit');
    if (k === 'card_payment' && !title.trim()) setTitle('Credit card bill');
  };

  // Warn (but don't block) when this would overdraw the balance or exceed the card limit.
  const warning = useMemo(() => {
    const value = parseAmount(amount);
    if (!value || kind === 'income') return null;
    const others = data.transactions.filter((t) => t.id !== editing?.id);
    const b = computeBalances(settings, others, now);
    if (kind === 'expense' && account === 'credit' && settings.creditLimit > 0 && value > b.availableCredit) {
      return `This takes you ${money(value - b.availableCredit)} over your credit limit.`;
    }
    if ((kind === 'card_payment' || account === 'debit') && value > b.balance) {
      return `This is ${money(value - b.balance)} more than your available balance.`;
    }
    if (kind === 'card_payment' && value > b.creditUsed) {
      return `You only owe ${money(Math.max(b.creditUsed, 0))} on the card.`;
    }
    return null;
  }, [amount, kind, account, data.transactions, editing?.id, settings, now, money]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    const nextErrors: typeof errors = {};
    if (!value) nextErrors.amount = 'Enter an amount greater than zero, like 250 or 1,250.50.';
    if (!title.trim()) nextErrors.title = 'Add a short title so you can find this later.';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(date)) nextErrors.date = 'Pick a date and time.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !value) return;

    const txn: Transaction = {
      id: editing?.id ?? newId(),
      title: title.trim(),
      amount: value,
      kind,
      account: kind === 'card_payment' ? 'debit' : account,
      category,
      date,
      note: note.trim() || undefined,
      recurringId: editing?.recurringId,
    };
    dispatch(editing ? { type: 'updateTxn', txn } : { type: 'addTxn', txn });
    onClose();
  };

  const remove = () => {
    if (!editing) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    dispatch({ type: 'deleteTxn', id: editing.id });
    onClose();
  };

  const fromRule = editing?.recurringId
    ? data.recurring.find((r) => r.id === editing.recurringId)?.title
    : undefined;

  return (
    <Sheet title={editing ? 'Edit transaction' : 'New transaction'} onClose={onClose}>
      <form className="form" onSubmit={save} noValidate>
        {editing?.recurringId && (
          <p className="hint">Added automatically{fromRule ? ` from “${fromRule}”` : ' by a recurring payment'}.</p>
        )}

        <Segmented
          label="Type"
          value={kind}
          onChange={changeKind}
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
            { value: 'card_payment', label: 'Card bill' },
          ]}
        />

        <label className="field amount-field">
          <span className="field-label">Amount</span>
          <input
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={Boolean(errors.amount)}
          />
          {errors.amount && <span className="error">{errors.amount}</span>}
        </label>

        <label className="field">
          <span className="field-label">{kind === 'income' ? 'What is it?' : 'What was it for?'}</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'income' ? 'Salary, freelance, refund…' : 'Groceries at DMart'}
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title && <span className="error">{errors.title}</span>}
        </label>

        {kind === 'card_payment' ? (
          <p className="hint">Paid from your bank balance to your credit card. Your available credit goes back up.</p>
        ) : (
          <div className="field">
            <span className="field-label">{kind === 'income' ? 'Received in' : 'Paid with'}</span>
            <Segmented
              label={kind === 'income' ? 'Received in' : 'Paid with'}
              value={account}
              onChange={setAccount}
              options={[
                { value: 'debit', label: kind === 'income' ? 'Bank (debit)' : 'Debit card / bank', tone: 'debit' },
                { value: 'credit', label: kind === 'income' ? 'Card refund' : 'Credit card', tone: 'credit' },
              ]}
            />
          </div>
        )}

        {warning && <p className="warning">{warning}</p>}

        <label className="field">
          <span className="field-label">Category</span>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setCategoryTouched(true);
            }}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Date and time</span>
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value.slice(0, 16))}
            aria-invalid={Boolean(errors.date)}
          />
          {date > now && <span className="hint">This is in the future, so it counts from that time.</span>}
          {errors.date && <span className="error">{errors.date}</span>}
        </label>

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="form-actions">
          <button type="submit" className="button primary">
            {editing ? 'Save changes' : 'Add transaction'}
          </button>
          {editing && (
            <button type="button" className="button danger" onClick={remove}>
              {confirmDelete ? 'Tap again to delete' : 'Delete transaction'}
            </button>
          )}
        </div>
      </form>
    </Sheet>
  );
}
