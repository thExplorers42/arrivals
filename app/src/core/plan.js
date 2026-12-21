// The expected-date model. Deterministic, and every number can be explained in one sentence.
//
// A PO line has a *plan*: the deliveries the supplier last stated (each part has a kind, a date or window,
// and a quantity). Each part becomes a dock date (ship + transit days), and then an *expected* date,
// adjusted by how this supplier has kept past promises. Lines without a stated date are estimated from
// the supplier's order-to-receipt history.
import { addDays, addWorkdays, diffDays, fmt, fmtWindow, maxDate, minDate, rollForward, weekday, workdaysBetween } from './dates.js';

export const RISK_ORDER = { late: 0, atRisk: 1, unknown: 2, onTrack: 3, done: 4 };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const num = (n) => Number(n).toLocaleString('en-US');

export const openQty = (line) => Math.max(0, (line.qty || 0) - (line.received || 0));

/** Dock date (and earliest dock date) for one stated part, or null for an undated part. */
export function dockOf(part, { transitDays = 0, holidays = [], today } = {}) {
  const conv = (d) => addWorkdays(d, transitDays, holidays);
  switch (part.kind) {
    case 'dock':
      // The supplier named the arrival day itself (weekend receiving slots exist), so no rolling.
      if (part.date) return { dock: part.date, low: part.date };
      if (part.window) return { dock: part.window.to, low: part.window.from };
      return null;
    case 'ship':
    case 'ready':
      if (part.date) return { dock: conv(part.date), low: conv(part.date) };
      if (part.window) return { dock: conv(part.window.to), low: conv(part.window.from) };
      return null;
    case 'shipped': {
      const shipped = part.date || part.at || today;
      const d = conv(shipped);
      return { dock: d, low: d };
    }
    default:
      return null;
  }
}

/** "in the week of Mon 28 Dec" for a Monday-to-Friday window, otherwise "between Tue 29 Dec and Tue 5 Jan". */
const windowWords = (w, ref) => (weekday(w.from) === 1 && diffDays(w.from, w.to) === 4
  ? `in the week of ${fmt(w.from, ref)}`
  : `between ${fmt(w.from, ref)} and ${fmt(w.to, ref)}`);

const describePart = (part, ref) => {
  const when = part.date ? fmt(part.date, ref) : part.window ? windowWords(part.window, ref) : '';
  switch (part.kind) {
    case 'dock': return `at your dock ${when}`;
    case 'ship': return `ships ${when}`;
    case 'ready': return `ready for collection ${when}`;
    case 'shipped': return part.date ? `shipped ${when}` : 'shipped';
    default: return 'no date yet';
  }
};
export { describePart };

/**
 * Expected arrival for one part. supplier: { name, transitDays, lead: leadStats, slip: slipStats }.
 * Returns { qty, dock, low, high, expected, basis, why, overdue }.
 */
export function expectPart(part, line, po, ctx) {
  const { today, holidays = [], supplier = {} } = ctx;
  const name = supplier.name || 'This supplier';
  const tomorrow = addWorkdays(today, 1, holidays);
  const docked = dockOf(part, { transitDays: supplier.transitDays || 0, holidays, today: part.at || today });
  const slip = supplier.slip || { n: 0 };
  const lead = supplier.lead || { n: 0 };

  if (docked) {
    let expected = docked.dock;
    let low = docked.low;
    let high = docked.dock;
    let basis = 'promise';
    // Sentence form for "<supplier> said it …": list phrases like "at your dock Tue 22 Dec" need a verb here.
    const said = part.kind === 'dock' ? `arrives ${describePart(part, today)}` : part.kind === 'ready' ? `is ${describePart(part, today)}` : describePart(part, today);
    const transit = supplier.transitDays || 0;
    // "said it ships Thu 31 Dec: at your dock Tue 5 Jan with 2 days in transit" (no conversion when they named the dock date).
    const atDock = part.kind === 'dock' ? '' : `: at your dock ${fmt(docked.dock, today)}${transit ? ` with ${plural(transit, 'working day')} in transit` : ''}`;
    let why;
    if (part.kind !== 'shipped' && slip.n >= 3 && slip.median > 0) {
      // The expected date adds the median slip over all their promises (on-time ones count as 0), and the
      // sentence names that same number, so a buyer can redo the sum. A closed dock day moves it on.
      const days = Math.round(slip.median);
      const raw = addDays(docked.dock, days);
      expected = rollForward(raw, holidays);
      high = rollForward(addDays(docked.dock, Math.max(Math.round(slip.p80 || 0), days)), holidays);
      basis = 'promise+record';
      const closed = expected !== raw ? ` (the dock is closed ${fmt(raw, today)})` : '';
      why = `${name} said it ${said}${atDock}. At the median their promises run ${plural(days, 'day')} late (${slip.late} of the last ${slip.n} were late), so expect ${fmt(expected, today)}${closed}.`;
    } else if (part.kind !== 'shipped' && slip.n >= 3) {
      why = `${name} said it ${said}${atDock}. They kept ${slip.n - slip.late} of their last ${plural(slip.n, 'promise')}.`;
    } else {
      why = part.kind === 'shipped'
        ? `${name} said it ${said}${part.tracking ? ` (tracking ${part.tracking})` : ''}${atDock}.`
        : `${name} said it ${said}${atDock}. ${slip.n ? `Only ${plural(slip.n, 'past promise')} on record` : 'No past promises on record yet'}, so no adjustment.`;
    }
    let overdue = false;
    if (expected < tomorrow && part.kind !== 'shipped') {
      overdue = true;
      why = `${name} said it ${said}, and it has not arrived.`;
      expected = tomorrow;
      high = maxDate(high, tomorrow);
      low = maxDate(low, tomorrow);
    } else if (expected < today) {
      overdue = true;
      expected = today;
      high = maxDate(high, today);
      low = maxDate(low, today);
    }
    return { qty: part.qty, kind: part.kind, dock: docked.dock, low, high, expected, basis, why, overdue };
  }

  // No date from the supplier: estimate from their order-to-receipt history.
  const reason = part.quote && part.kind === 'none' ? ` They said "${part.quote}".` : '';
  if (lead.n >= 5 && po.orderDate) {
    let expected = rollForward(addDays(po.orderDate, Math.round(lead.p50)), holidays);
    let low = rollForward(addDays(po.orderDate, Math.round(lead.p20)), holidays);
    let high = rollForward(addDays(po.orderDate, Math.round(lead.p80)), holidays);
    let why = `No date from ${name} yet.${reason} Their orders usually arrive ${Math.round(lead.p50)} days after ordering (most in ${Math.round(lead.p20)}–${Math.round(lead.p80)} days, from the last ${num(lead.n)}), so expect about ${fmt(expected, today)}.`;
    let overdue = false;
    if (expected < tomorrow) {
      overdue = true;
      why = `No date from ${name} yet.${reason} Ordered ${fmt(po.orderDate, today)}, longer than their usual ${Math.round(lead.p50)} days.`;
      expected = tomorrow;
      low = tomorrow;
      high = maxDate(high, addWorkdays(today, 5, holidays));
    }
    return { qty: part.qty, kind: 'none', dock: null, low, high, expected, basis: 'history', why, overdue };
  }
  return {
    qty: part.qty, kind: 'none', dock: null, low: null, high: null, expected: null, basis: 'none', overdue: false,
    why: `No date from ${name} yet.${reason} ${lead.n ? `Only ${plural(lead.n, 'past order')} on record` : 'No order history yet'}, so there is no estimate until they give a date.`,
  };
}

const partRisk = (p, need, today, holidays) => {
  if (!p.expected) return workdaysBetween(today, need, holidays) > 10 ? 'unknown' : 'atRisk';
  if (p.expected > need) return 'late';
  if (p.high && p.high > need) return 'atRisk';
  return 'onTrack';
};

/** Computes parts, expected, risk and state for one line. Pure; returns a new line. */
export function assessLine(line, po, ctx) {
  const { today, holidays = [] } = ctx;
  const open = openQty(line);
  const out = { ...line };
  if (line.cancelled) return { ...out, parts: [], expected: null, risk: 'done', state: 'cancelled', daysLate: 0 };
  if (open <= 0) return { ...out, parts: [], expected: null, risk: 'done', state: 'received', daysLate: 0 };

  const plan = Array.isArray(line.plan) ? line.plan : [];
  const stated = [];
  let covered = 0;
  for (const part of plan) {
    if (covered >= open) break;
    const qty = part.qty == null ? open - covered : Math.min(part.qty, open - covered);
    stated.push({ ...part, qty });
    covered += qty;
  }
  if (covered < open) stated.push({ kind: 'none', qty: open - covered, implicit: true });

  const parts = stated.map((p) => {
    const e = expectPart(p, line, po, ctx);
    return { ...e, implicit: Boolean(p.implicit), risk: partRisk(e, line.need, today, holidays), quote: p.quote || null };
  });
  const risk = parts.reduce((w, p) => (RISK_ORDER[p.risk] < RISK_ORDER[w] ? p.risk : w), 'onTrack');
  const dated = parts.filter((p) => p.expected);
  const expected = dated.length === parts.length && dated.length ? maxDate(...dated.map((p) => p.expected)) : null;
  const low = dated.length ? minDate(...dated.map((p) => p.low)) : null;
  const high = dated.length === parts.length && dated.length ? maxDate(...dated.map((p) => p.high)) : null;
  const daysLate = expected && expected > line.need ? workdaysBetween(line.need, expected, holidays) : 0;

  const explicit = parts.filter((p) => !p.implicit);
  let state;
  if ((line.received || 0) > 0) state = 'partReceived';
  else if (!plan.length) state = 'awaiting';
  else if (explicit.every((p) => p.kind === 'shipped') && !parts.some((p) => p.implicit)) state = 'shipped';
  else if (parts.some((p) => p.kind === 'none')) state = 'noDate';
  else state = 'confirmed';

  const lineExpected = expected || (dated.length ? maxDate(...dated.map((p) => p.expected)) : null);
  return {
    ...out,
    parts,
    expected: { date: expected, low, high, basis: parts[0]?.basis || 'none', partial: !expected && Boolean(lineExpected) },
    risk,
    state,
    daysLate,
  };
}

/** Assesses every line and builds the PO summary used by the queue, JQL and the panel lozenge. */
export function assessPO(po, ctx) {
  const { today, holidays = [] } = ctx;
  const lines = (po.lines || []).map((l) => assessLine(l, po, ctx));
  const open = lines.filter((l) => l.risk !== 'done');
  const worst = [...open].sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk] || (a.need < b.need ? -1 : 1))[0];
  let summary;
  if (!worst) {
    summary = { risk: 'done', text: 'All lines received', need: null, expected: null, daysLate: 0, line: null, openLines: 0 };
  } else {
    const exp = worst.expected?.date;
    const ln = lines.length > 1 ? `Line ${worst.no}` : (worst.description || 'This line');
    let text;
    if (worst.risk === 'late') text = `${ln} expected ${fmt(exp, today)}, needed ${fmt(worst.need, today)} (${plural(worst.daysLate, 'working day')} late)`;
    else if (worst.risk === 'atRisk') {
      text = exp
        ? `${ln} could miss ${fmt(worst.need, today)}: expected ${fmt(exp, today)}, possibly ${fmt(worst.expected.high, today)}`
        : `${ln} has no date yet and is needed ${fmt(worst.need, today)}`;
    } else if (worst.risk === 'unknown') text = `${ln} has no date yet (needed ${fmt(worst.need, today)})`;
    else text = open.length > 1 ? `All ${open.length} open lines expected before they're needed` : `Expected ${fmt(exp, today)}, needed ${fmt(worst.need, today)}`;
    summary = {
      risk: worst.risk, text, need: worst.need, expected: exp || null, daysLate: worst.daysLate || 0, line: worst.no,
      openLines: open.length,
    };
  }
  const docks = open.flatMap((l) => l.parts.filter((p) => p.dock && p.kind !== 'shipped').map((p) => p.dock)).filter((d) => d >= today);
  return {
    ...po,
    lines,
    summary,
    needs: open.map((l) => l.need).filter(Boolean),
    expecteds: open.map((l) => l.expected?.date).filter(Boolean),
    nextDock: minDate(...docks),
    assessedOn: today,
  };
}

/** Days between order and need, used to explain a tight order. */
export const orderWindow = (po, line) => (po.orderDate && line.need ? diffDays(po.orderDate, line.need) : null);
