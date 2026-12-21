// Supplier record statistics. Quantiles use linear interpolation (the pandas default), so the numbers
// match data/scripts/bpi2019_analyse.py exactly.
import { diffDays } from './dates.js';

export const quantile = (sorted, q) => {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

const round1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

/** Order → first receipt, in calendar days. pairs: [{ order: ISO, receipt: ISO }] */
export const leadStats = (pairs = []) => {
  const xs = pairs
    .map((p) => (p.days != null ? p.days : diffDays(p.order, p.receipt)))
    .filter((x) => Number.isFinite(x) && x >= 0 && x < 365)
    .sort((a, b) => a - b);
  if (!xs.length) return { n: 0 };
  return { n: xs.length, p20: round1(quantile(xs, 0.2)), p50: round1(quantile(xs, 0.5)), p80: round1(quantile(xs, 0.8)) };
};

/**
 * Promise kept or not: received date minus promised dock date, in calendar days (positive = late).
 * pairs: [{ promised: ISO, received: ISO }]
 */
export const slipStats = (pairs = []) => {
  const xs = pairs
    .map((p) => diffDays(p.promised, p.received))
    .filter((x) => Number.isFinite(x) && Math.abs(x) < 120)
    .sort((a, b) => a - b);
  if (!xs.length) return { n: 0 };
  const late = xs.filter((x) => x > 0).length;
  return {
    n: xs.length,
    late,
    keptRate: Math.round(((xs.length - late) / xs.length) * 100) / 100,
    median: round1(quantile(xs, 0.5)),
    p20: round1(quantile(xs, 0.2)),
    p80: round1(quantile(xs, 0.8)),
    medianLate: late ? round1(quantile(xs.filter((x) => x > 0), 0.5)) : 0,
  };
};

/** A supplier "keeps promises" unless their median slip is 2+ days or fewer than 60% of promises were kept. */
export const isReliable = (slip) => !slip || slip.n < 3 || (slip.median < 2 && slip.keptRate >= 0.6);
