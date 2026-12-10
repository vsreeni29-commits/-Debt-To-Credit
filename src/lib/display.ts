import { addDays, parseLocal, type Frequency } from './dates';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function ordinal(n: number): string {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  const suffix = ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
  return `${n}${suffix}`;
}

/** "15 Dec", or "15 Dec 2027" when the year differs from `now`'s. */
export function shortDate(dateTime: string, now?: string): string {
  const d = parseLocal(dateTime);
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  if (now && dateTime.slice(0, 4) !== now.slice(0, 4)) return `${base} ${d.getFullYear()}`;
  return base;
}

/** Heading for a day in a list: Today, Yesterday, Tomorrow, or "Tue, 8 Dec". */
export function dayLabel(day: string, now: string): string {
  const today = now.slice(0, 10);
  if (day === today) return 'Today';
  if (day === addDays(now, -1).slice(0, 10)) return 'Yesterday';
  if (day === addDays(now, 1).slice(0, 10)) return 'Tomorrow';
  const d = parseLocal(`${day}T00:00`);
  return `${DAYS[d.getDay()]}, ${shortDate(`${day}T00:00`, now)}`;
}

export function timeLabel(dateTime: string): string {
  const [hh, mm] = dateTime.slice(11, 16).split(':').map(Number);
  const suffix = hh < 12 ? 'am' : 'pm';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export function monthName(month: string): string {
  return MONTHS_LONG[Number(month.slice(5, 7)) - 1];
}

export function repeatsLabel(frequency: Frequency, nextDue: string, anchorDay: number): string {
  const d = parseLocal(nextDue);
  if (frequency === 'weekly') return `every ${DAYS_LONG[d.getDay()]}`;
  if (frequency === 'yearly') return `every year on ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return `every month on the ${ordinal(anchorDay)}`;
}
