// Plant-local calendar dates as ISO strings ('2027-01-14'). No time zones inside the engine:
// "today" is computed once, in the buyer's time zone, and passed in.

const DAY = 86400000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`))
  && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

const toMs = (s) => Date.parse(`${s}T00:00:00Z`);
const fromMs = (ms) => new Date(ms).toISOString().slice(0, 10);

export const addDays = (s, n) => fromMs(toMs(s) + Math.round(n) * DAY);
/** Calendar days from a to b (b - a). */
export const diffDays = (a, b) => Math.round((toMs(b) - toMs(a)) / DAY);
/** 0 = Sunday … 6 = Saturday */
export const weekday = (s) => new Date(toMs(s)).getUTCDay();
export const weekdayName = (s) => WEEKDAYS[weekday(s)];

export const isWorkday = (s, holidays = []) => {
  const d = weekday(s);
  return d !== 0 && d !== 6 && !holidays.includes(s);
};

/** The date itself if it is a working day, else the next working day. */
export const rollForward = (s, holidays = []) => {
  let d = s;
  while (!isWorkday(d, holidays)) d = addDays(d, 1);
  return d;
};

/** n working days after s (n = 0 rolls s forward to a working day). Negative n goes back. */
export const addWorkdays = (s, n, holidays = []) => {
  if (n === 0) return rollForward(s, holidays);
  let d = s;
  let left = Math.abs(n);
  const step = n > 0 ? 1 : -1;
  while (left > 0) {
    d = addDays(d, step);
    if (isWorkday(d, holidays)) left -= 1;
  }
  return d;
};

/** Working days after a, up to and including b. Negative when b is before a. */
export const workdaysBetween = (a, b, holidays = []) => {
  if (a === b) return 0;
  const sign = toMs(b) > toMs(a) ? 1 : -1;
  let d = a;
  let n = 0;
  while (d !== b) {
    d = addDays(d, sign);
    if (isWorkday(d, holidays)) n += 1;
  }
  return sign * n;
};

export const maxDate = (...ds) => ds.filter(Boolean).sort().at(-1) || null;
export const minDate = (...ds) => ds.filter(Boolean).sort()[0] || null;

/** "Fri 9 Jan". The year is added only when the date is more than about six months from the reference
 * date, so "Mon 4 Jan" read in late December means next week, as people write it. */
export const fmt = (s, ref) => {
  if (!s) return '';
  const d = new Date(toMs(s));
  const base = `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return ref && Math.abs(diffDays(ref, s)) > 182 ? `${base} ${s.slice(0, 4)}` : base;
};

/** "9 Jan" */
export const fmtShort = (s) => {
  if (!s) return '';
  const d = new Date(toMs(s));
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

export const fmtWindow = (w, ref) => (w ? `${fmt(w.from, ref)} – ${fmt(w.to, ref)}` : '');

/** Today's date in an IANA time zone, e.g. todayIn('America/New_York'). */
export const todayIn = (tz, now = new Date()) => {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const get = (t) => parts.find((p) => p.type === t)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return now.toISOString().slice(0, 10);
  }
};

/** Local hour (0–23) in a time zone. */
export const hourIn = (tz, now = new Date()) => {
  try {
    return Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz || 'UTC', hour: '2-digit', hour12: false }).format(now)) % 24;
  } catch {
    return now.getUTCHours();
  }
};

export const mondayOf = (s) => addDays(s, -((weekday(s) + 6) % 7));
