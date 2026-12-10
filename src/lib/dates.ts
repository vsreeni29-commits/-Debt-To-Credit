/**
 * Dates are stored as local wall-clock strings "YYYY-MM-DDTHH:mm".
 * They sort correctly as plain strings and never shift with time zones,
 * which is what you want for "my EMI goes out on the 5th at 9am".
 */

export type Frequency = 'monthly' | 'weekly' | 'yearly';

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalDateTime(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseLocal(dateTime: string): Date {
  const [date, time = '00:00'] = dateTime.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export function addDays(dateTime: string, days: number): string {
  const d = parseLocal(dateTime);
  d.setDate(d.getDate() + days);
  return toLocalDateTime(d);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * The next due date after `from`. `anchorDay` is the day of month the
 * payment is meant for (e.g. 31): short months clamp to their last day,
 * and later months go back to the anchor.
 */
export function nextOccurrence(from: string, frequency: Frequency, anchorDay: number): string {
  if (frequency === 'weekly') return addDays(from, 7);

  const d = parseLocal(from);
  const step = frequency === 'monthly' ? 1 : 12;
  const monthIndex = d.getMonth() + step;
  const year = d.getFullYear() + Math.floor(monthIndex / 12);
  const month = monthIndex % 12;
  const day = Math.min(anchorDay, daysInMonth(year, month));
  return toLocalDateTime(new Date(year, month, day, d.getHours(), d.getMinutes()));
}
