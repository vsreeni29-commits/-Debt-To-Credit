import { useMemo, useState, type FormEvent } from 'react';
import { addDays, type Frequency } from '../lib/dates';
import { newId } from '../lib/id';
import { amountToInput, parseAmount } from '../lib/money';
import type { Account, RecurringRule, TxnKind } from '../lib/types';
import { useSettings, useStore } from '../store';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';

const DEFAULT_CATEGORY: Record<TxnKind, string> = {
  expense: 'EMI & Loans',
  income: 'Salary',
  card_payment: 'Card payment',
};

function defaultNextDue(now: string): string {
  const today9 = `${now.slice(0, 10)}T09:00`;
  return today9 > now ? today9 : `${addDays(now, 1).slice(0, 10)}T09:00`;
}

export function RuleSheet({ editing, onClose }: { editing?: RecurringRule; onClose: () => void }) {
  const { dispatch, now } = useStore();
  const settings = useSettings();

  const [kind, setKind] = useState<TxnKind>(editing?.kind ?? 'expense');
  const [account, setAccount] = useState<Account>(editing?.account ?? 'debit');
  const [amount, setAmount] = useState(editing ? amountToInput(editing.amount) : '');
  const [title, setTitle] = useState(editing?.title ?? '');
  const [category, setCategory] = useState(editing?.category ?? DEFAULT_CATEGORY.expense);
  const [categoryTouched, setCategoryTouched] = useState(Boolean(editing));
  const [frequency, setFrequency] = useState<Frequency>(editing?.frequency ?? 'monthly');
  const [nextDue, setNextDue] = useState(editing?.nextDue ?? defaultNextDue(now));
  const [remaining, setRemaining] = useState(
    editing?.remaining === null || editing?.remaining === undefined ? '' : String(editing.remaining),
  );
  const [note, setNote] = useState(editing?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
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
  };

  const dueChanged = !editing || nextDue !== editing.nextDue;

  const save = (e: FormEvent) => {
    e.preventDefault();
    const value = parseAmount(amount);
    const left = remaining.trim() === '' ? null : Number(remaining);
    // A finished EMI comes back to life when given more payments; a paused one stays paused.
    const willBeActive = editing ? editing.active || (editing.remaining === 0 && left !== 0) : true;
    const next: Record<string, string> = {};
    if (!value) next.amount = 'Enter an amount greater than zero.';
    if (!title.trim()) next.title = 'Give it a name, like “Home loan EMI”.';
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(nextDue)) next.nextDue = 'Pick a date and time.';
    else if (willBeActive && nextDue <= now)
      next.nextDue = 'Pick a time from now on. Payments that already went out are part of your balance already.';
    const finished = editing?.remaining === 0;
    if (left !== null && (!Number.isInteger(left) || left < (finished ? 0 : 1)))
      next.remaining = 'Enter a whole number like 12, or leave it empty.';
    setErrors(next);
    if (Object.keys(next).length > 0 || !value) return;

    const rule: RecurringRule = {
      id: editing?.id ?? newId(),
      title: title.trim(),
      amount: value,
      kind,
      account: kind === 'card_payment' ? 'debit' : account,
      category,
      frequency,
      anchorDay: Number(nextDue.slice(8, 10)),
      nextDue,
      remaining: left,
      active: willBeActive,
      note: note.trim() || undefined,
    };
    // Keep the original day (e.g. the 31st) when only a short month moved the date.
    if (editing && !dueChanged) rule.anchorDay = editing.anchorDay;
    dispatch({ type: 'saveRule', rule, now });
    onClose();
  };

  const remove = () => {
    if (!editing) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    dispatch({ type: 'deleteRule', id: editing.id });
    onClose();
  };

  return (
    <Sheet title={editing ? 'Edit recurring payment' : 'New recurring payment'} onClose={onClose}>
      <form className="form" onSubmit={save} noValidate>
        <Segmented
          label="Type"
          value={kind}
          onChange={changeKind}
          options={[
            { value: 'expense', label: 'Payment' },
            { value: 'income', label: 'Income' },
            { value: 'card_payment', label: 'Card bill' },
          ]}
        />

        <label className="field amount-field">
          <span className="field-label">Amount each time</span>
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
          <span className="field-label">Name</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={kind === 'income' ? 'Salary' : 'Home loan EMI'}
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title && <span className="error">{errors.title}</span>}
        </label>

        {kind === 'card_payment' ? (
          <p className="hint">Autopay from your bank to your credit card.</p>
        ) : (
          <div className="field">
            <span className="field-label">{kind === 'income' ? 'Received in' : 'Debited from'}</span>
            <Segmented
              label={kind === 'income' ? 'Received in' : 'Debited from'}
              value={account}
              onChange={setAccount}
              options={[
                { value: 'debit', label: 'Bank (debit)', tone: 'debit' },
                { value: 'credit', label: kind === 'income' ? 'Card refund' : 'Credit card', tone: 'credit' },
              ]}
            />
          </div>
        )}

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

        <div className="field">
          <span className="field-label">Repeats</span>
          <Segmented
            label="Repeats"
            value={frequency}
            onChange={setFrequency}
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
          />
        </div>

        <label className="field">
          <span className="field-label">Next payment on</span>
          <input
            type="datetime-local"
            value={nextDue}
            onChange={(e) => setNextDue(e.target.value.slice(0, 16))}
            aria-invalid={Boolean(errors.nextDue)}
          />
          {errors.nextDue ? (
            <span className="error">{errors.nextDue}</span>
          ) : (
            <span className="hint">It is added to your transactions automatically at this time, then again {frequency === 'weekly' ? 'every week' : frequency === 'yearly' ? 'every year' : 'every month'}.</span>
          )}
        </label>

        <label className="field">
          <span className="field-label">Payments left (optional)</span>
          <input
            inputMode="numeric"
            placeholder="Leave empty if it doesn't end"
            value={remaining}
            onChange={(e) => setRemaining(e.target.value.replace(/[^\d]/g, ''))}
            aria-invalid={Boolean(errors.remaining)}
          />
          {errors.remaining ? (
            <span className="error">{errors.remaining}</span>
          ) : (
            <span className="hint">For an EMI, the number of instalments still to pay. It stops by itself after the last one.</span>
          )}
        </label>

        <label className="field">
          <span className="field-label">Note (optional)</span>
          <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>

        <div className="form-actions">
          <button type="submit" className="button primary">
            {editing ? 'Save changes' : 'Add recurring payment'}
          </button>
          {editing && (
            <button type="button" className="button danger" onClick={remove}>
              {confirmDelete ? 'Tap again to delete' : 'Delete recurring payment'}
            </button>
          )}
          {editing && confirmDelete && (
            <p className="hint">Transactions it already added stay in your list.</p>
          )}
        </div>
      </form>
    </Sheet>
  );
}
