import { useState, type FormEvent } from 'react';
import { newId } from '../lib/id';
import { parseAmount } from '../lib/money';
import { buildSetup } from '../lib/setup';
import { currentTime, useStore } from '../store';

export const CURRENCIES = [
  { code: 'INR', label: 'Indian rupee (₹)' },
  { code: 'USD', label: 'US dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British pound (£)' },
  { code: 'AED', label: 'UAE dirham' },
  { code: 'SGD', label: 'Singapore dollar' },
];

/** Empty means zero; anything else must be a valid amount. */
export function optionalAmount(text: string): number | null {
  if (text.trim() === '') return 0;
  return parseAmount(text);
}

export function Setup() {
  const { dispatch } = useStore();
  const [form, setForm] = useState({
    currency: 'INR',
    salary: '',
    payday: '1',
    balance: '',
    creditLimit: '',
    creditUsed: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const values = {
      salary: optionalAmount(form.salary),
      balance: optionalAmount(form.balance),
      creditLimit: optionalAmount(form.creditLimit),
      creditUsed: optionalAmount(form.creditUsed),
    };
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(values)) {
      if (v === null) next[k] = 'Enter a number like 45000 or 45,000.50, or leave it empty.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const now = currentTime();
    const { settings, recurring } = buildSetup(
      {
        currency: form.currency,
        salary: values.salary ?? 0,
        payday: Number(form.payday),
        balance: values.balance ?? 0,
        creditLimit: values.creditLimit ?? 0,
        creditUsed: values.creditUsed ?? 0,
      },
      now,
      newId,
    );
    dispatch({ type: 'setup', settings, recurring, now });
  };

  return (
    <main className="setup">
      <div className="brand-mark" aria-hidden="true">
        <span className="debt">Debt</span>
        <span className="to">to</span>
        <span className="credit">Credit</span>
      </div>
      <h1>Set up your money</h1>
      <p className="lede">
        Enter today’s numbers. Everything stays on this device, and you can change it later in Settings.
      </p>

      <form className="form" onSubmit={submit} noValidate>
        <fieldset>
          <legend>Salary</legend>
          <label className="field">
            <span className="field-label">Monthly take-home salary</span>
            <input inputMode="decimal" value={form.salary} onChange={set('salary')} placeholder="75,000" aria-invalid={Boolean(errors.salary)} />
            {errors.salary && <span className="error">{errors.salary}</span>}
          </label>
          <label className="field">
            <span className="field-label">Salary arrives on</span>
            <select value={form.payday} onChange={set('payday')}>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Day {d} of the month
                </option>
              ))}
            </select>
            <span className="hint">It is added to your balance automatically every month from the next payday.</span>
          </label>
        </fieldset>

        <fieldset>
          <legend>Bank</legend>
          <label className="field">
            <span className="field-label">Bank balance today</span>
            <input inputMode="decimal" value={form.balance} onChange={set('balance')} placeholder="0" aria-invalid={Boolean(errors.balance)} />
            {errors.balance ? (
              <span className="error">{errors.balance}</span>
            ) : (
              <span className="hint">What your bank shows right now, including this month’s salary if it has arrived.</span>
            )}
          </label>
        </fieldset>

        <fieldset>
          <legend>Credit card</legend>
          <label className="field">
            <span className="field-label">Credit limit</span>
            <input inputMode="decimal" value={form.creditLimit} onChange={set('creditLimit')} placeholder="Leave empty if you have no card" aria-invalid={Boolean(errors.creditLimit)} />
            {errors.creditLimit && <span className="error">{errors.creditLimit}</span>}
          </label>
          <label className="field">
            <span className="field-label">Already owed on the card</span>
            <input inputMode="decimal" value={form.creditUsed} onChange={set('creditUsed')} placeholder="0" aria-invalid={Boolean(errors.creditUsed)} />
            {errors.creditUsed ? (
              <span className="error">{errors.creditUsed}</span>
            ) : (
              <span className="hint">The card’s current outstanding amount.</span>
            )}
          </label>
        </fieldset>

        <label className="field">
          <span className="field-label">Currency</span>
          <select value={form.currency} onChange={set('currency')}>
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="button primary wide">
          Start tracking
        </button>
      </form>
    </main>
  );
}
