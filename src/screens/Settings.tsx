import { useRef, useState, type FormEvent } from 'react';
import { amountToInput } from '../lib/money';
import { parseBackup, serializeBackup } from '../lib/storage';
import { exportFile } from '../platform';
import { currentTime, useSettings, useStore } from '../store';
import { CURRENCIES, optionalAmount } from './Setup';

export function Settings() {
  const { data, dispatch } = useStore();
  const settings = useSettings();
  const fileInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    openingBalance: amountToInput(settings.openingBalance),
    creditLimit: amountToInput(settings.creditLimit),
    openingCreditUsed: amountToInput(settings.openingCreditUsed),
  });
  const [formMessage, setFormMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [backupMessage, setBackupMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);

  const saveStart = (e: FormEvent) => {
    e.preventDefault();
    const openingBalance = optionalAmount(form.openingBalance);
    const creditLimit = optionalAmount(form.creditLimit);
    const openingCreditUsed = optionalAmount(form.openingCreditUsed);
    if (openingBalance === null || creditLimit === null || openingCreditUsed === null) {
      setFormMessage({ text: 'Use numbers like 45000 or 45,000.50.', error: true });
      return;
    }
    dispatch({ type: 'updateSettings', settings: { ...settings, openingBalance, creditLimit, openingCreditUsed } });
    setFormMessage({ text: 'Starting point saved. Your balances are updated.' });
  };

  const addCategory = (e: FormEvent) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name || settings.categories.some((c) => c.toLowerCase() === name.toLowerCase())) return;
    dispatch({ type: 'updateSettings', settings: { ...settings, categories: [...settings.categories, name] } });
    setNewCategory('');
  };

  const removeCategory = (name: string) => {
    dispatch({ type: 'updateSettings', settings: { ...settings, categories: settings.categories.filter((c) => c !== name) } });
  };

  const exportBackup = async () => {
    try {
      await exportFile(`debt-to-credit-backup-${currentTime().slice(0, 10)}.json`, serializeBackup(data));
      setBackupMessage({ text: 'Backup exported. Keep the file somewhere safe, like Google Drive or email.' });
    } catch (err) {
      setBackupMessage({ text: `Export didn’t finish: ${(err as Error).message}`, error: true });
    }
  };

  const importBackup = async (file: File | undefined) => {
    if (!file) return;
    const result = parseBackup(await file.text());
    if (!result.ok) {
      setBackupMessage({ text: result.error, error: true });
      return;
    }
    dispatch({ type: 'replaceAll', data: result.data, now: currentTime() });
    if (result.data.settings) {
      setForm({
        openingBalance: amountToInput(result.data.settings.openingBalance),
        creditLimit: amountToInput(result.data.settings.creditLimit),
        openingCreditUsed: amountToInput(result.data.settings.openingCreditUsed),
      });
    }
    setBackupMessage({
      text: `Backup imported: ${result.data.transactions.length} transactions and ${result.data.recurring.length} recurring payments.`,
    });
  };

  return (
    <main className="screen">
      <h1 className="screen-title">Settings</h1>

      <section className="settings-section" aria-labelledby="start-label">
        <h2 id="start-label">Starting point</h2>
        <p className="hint">The numbers from the day you started tracking. Every transaction is counted from here.</p>
        <form className="form" onSubmit={saveStart} noValidate>
          <label className="field">
            <span className="field-label">Bank balance when you started</span>
            <input inputMode="decimal" value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Credit card limit</span>
            <input inputMode="decimal" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Owed on the card when you started</span>
            <input inputMode="decimal" value={form.openingCreditUsed} onChange={(e) => setForm({ ...form, openingCreditUsed: e.target.value })} />
          </label>
          {formMessage && <p className={formMessage.error ? 'error' : 'success'} role="status">{formMessage.text}</p>}
          <button type="submit" className="button primary">
            Save starting point
          </button>
        </form>
        <p className="hint">To change your salary or payday, edit “Salary” under Recurring.</p>
      </section>

      <section className="settings-section" aria-labelledby="currency-label">
        <h2 id="currency-label">Currency</h2>
        <label className="field">
          <span className="visually-hidden">Currency</span>
          <select
            value={settings.currency}
            onChange={(e) => dispatch({ type: 'updateSettings', settings: { ...settings, currency: e.target.value } })}
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="categories-label">
        <h2 id="categories-label">Categories</h2>
        <ul className="chips">
          {settings.categories.map((c) => (
            <li key={c} className="chip">
              {c}
              <button type="button" onClick={() => removeCategory(c)} aria-label={`Remove ${c}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
        <form className="inline-form" onSubmit={addCategory}>
          <label className="field">
            <span className="visually-hidden">New category</span>
            <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="New category" />
          </label>
          <button type="submit" className="button">
            Add
          </button>
        </form>
        <p className="hint">Removing a category doesn’t change transactions that already use it.</p>
      </section>

      <section className="settings-section" aria-labelledby="backup-label">
        <h2 id="backup-label">Backup</h2>
        <p className="hint">
          Your data lives only on this device. Export a backup to keep it safe, or to move it to another phone or
          to the website.
        </p>
        <div className="button-row">
          <button type="button" className="button" onClick={exportBackup}>
            Export backup
          </button>
          <button type="button" className="button" onClick={() => fileInput.current?.click()}>
            Import backup
          </button>
          <input
            ref={fileInput}
            type="file"
            className="visually-hidden"
            tabIndex={-1}
            onChange={(e) => {
              void importBackup(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        <p className="hint">Importing replaces everything currently in the app with the backup.</p>
        {backupMessage && <p className={backupMessage.error ? 'error' : 'success'} role="status">{backupMessage.text}</p>}
      </section>

      <section className="settings-section" aria-labelledby="erase-label">
        <h2 id="erase-label">Start over</h2>
        <p className="hint">Erase every transaction, recurring payment and setting on this device.</p>
        <button
          type="button"
          className="button danger"
          onClick={() => (confirmErase ? dispatch({ type: 'eraseAll' }) : setConfirmErase(true))}
        >
          {confirmErase ? 'Tap again to erase everything' : 'Erase all data'}
        </button>
      </section>
    </main>
  );
}
