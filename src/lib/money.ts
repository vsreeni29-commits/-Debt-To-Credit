/**
 * Money is stored as integer minor units (paise / cents) so that adding
 * up hundreds of transactions never drifts because of floating point.
 */

/** Parse what the user typed into minor units. Returns null if invalid or not positive. */
export function parseAmount(input: string): number | null {
  const cleaned = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return minor > 0 ? minor : null;
}

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string, withFraction: boolean): Intl.NumberFormat {
  const key = `${currency}:${withFraction}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: withFraction ? 2 : 0,
      maximumFractionDigits: withFraction ? 2 : 0,
    });
    formatters.set(key, f);
  }
  return f;
}

/** Format minor units for display, e.g. 12500000 INR -> "₹1,25,000". */
export function formatMoney(minor: number, currency: string): string {
  const withFraction = minor % 100 !== 0;
  return formatterFor(currency, withFraction).format(minor / 100);
}

/** Value to pre-fill an amount input with, e.g. 125050 -> "1250.50". */
export function amountToInput(minor: number): string {
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2);
}
