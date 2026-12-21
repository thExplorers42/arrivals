// The timeline's date scale: ISO dates to pixels, and Monday ticks that fit.
import { addDays, diffDays, fmtShort, maxDate, minDate, mondayOf } from '../core/dates.js';

export function scale({ today, rows }, width, pad = 9) {
  const all = rows.flatMap((r) => [r.need, r.promised, r.expected, r.high]);
  const from = minDate(today, ...rows.map((r) => r.need));
  // At least two weeks, so a single near date isn't stretched across the whole width.
  const to = maxDate(addDays(from, 14), ...all);
  const span = diffDays(from, to);
  const x = (d) => pad + Math.max(0, Math.min(1, diffDays(from, d) / span)) * (width - 2 * pad);
  return { from, to, x };
}

/** "Today", then as many Mondays as fit without touching. */
export function ticks(s, today, width, minGap = 52) {
  const step = Math.max(1, Math.ceil(minGap / ((7 / diffDays(s.from, s.to)) * width))) * 7;
  const start = { iso: today, x: s.x(today), label: 'Today' };
  const out = [];
  for (let d = addDays(mondayOf(s.from), 7); d <= s.to; d = addDays(d, step)) {
    if (Math.abs(s.x(d) - start.x) >= minGap) out.push({ iso: d, x: s.x(d), label: fmtShort(d) });
  }
  return [start, ...out];
}
