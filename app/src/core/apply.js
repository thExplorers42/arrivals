// Applying what a supplier said (or what the buyer recorded) to the PO record, with undo data.
import { dockOf, describePart, openQty } from './plan.js';
import { fmt, maxDate } from './dates.js';

const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const LOG_CAP = 40;
const PROMISE_CAP = 12;

const latestDock = (plan, ctx) => maxDate(...(plan || []).map((p) => dockOf(p, ctx)?.dock).filter(Boolean));

export function addLog(po, entry) {
  const log = [...(po.log || []), { ...entry, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }];
  return { ...po, log: log.slice(-LOG_CAP) };
}

/** One-line description of a line's new plan, for notes and read-backs. */
export function describePlan(line, plan, today) {
  return plan.map((p) => {
    const q = p.qty != null && p.qty !== openQty(line) ? `${Number(p.qty).toLocaleString('en-US')} ${line.uom || ''} `.replace(/\s+$/, ' ') : '';
    return `${q}${describePart(p, today)}`.trim();
  }).join('; ');
}

/**
 * ext: output of validateExtraction (only ext.lines is used).
 * meta: { today, source: { type, commentId, by, name }, transitDays, holidays }
 * Returns { po, changes: [{ no, before, after, slipped, prevDock, newDock, text }] }.
 */
const startOf = (p) => p.date || p.window?.from || '9999-12-31';

/**
 * A reply that names the parts it replaces ("the rest ships Monday" replaces [10.2]) keeps the other parts
 * of the line's current plan. Without ids, or when the quantities don't add up, the reply's parts replace
 * the plan, and any quantity it doesn't cover counts as undated, so Arrivals asks about it.
 */
export function mergePlan(line, before, fresh, raw = []) {
  const ids = new Set(raw.flatMap((p) => p.replaces || []));
  if (!ids.size || !before.length) return fresh;
  const kept = before.filter((p, i) => !ids.has(`${line.no}.${i + 1}`));
  if (!kept.length) return fresh;
  const all = [...kept, ...fresh];
  const known = all.reduce((sum, p) => sum + (p.qty ?? 0), 0);
  const blanks = all.filter((p) => p.qty == null).length;
  const rest = openQty(line) - known;
  if (blanks > 1 || rest < 0 || (blanks === 1 && rest === 0)) return fresh;
  return all.map((p) => (p.qty == null ? { ...p, qty: rest } : p)).sort((x, y) => startOf(x).localeCompare(startOf(y)));
}

export function applyStatements(po, ext, meta) {
  const { today, source = {}, transitDays = 0, holidays = [] } = meta;
  const dctx = { transitDays, holidays, today };
  const changes = [];
  const lines = (po.lines || []).map((line) => {
    const got = ext.lines?.[String(line.no)];
    if (!got) return line;
    const before = clone(line.plan || []);
    const fresh = got.parts.map((p) => ({
      qty: p.qty ?? null, kind: p.kind, date: p.date || null, window: p.window || null, tracking: p.tracking || null,
      quote: p.quote || null, at: today, source: { type: source.type || 'email', commentId: source.commentId || null, by: source.name || null },
    }));
    const plan = mergePlan(line, before, fresh, got.parts);
    const prevDock = latestDock(before, dctx);
    const newDock = latestDock(plan, dctx);
    const slipped = Boolean(prevDock && newDock && newDock > prevDock);
    const promises = [...(line.promises || [])];
    for (const p of fresh) {
      const d = dockOf(p, dctx);
      if (!d) continue;
      promises.push({ at: today, kind: p.kind, date: p.date, window: p.window, qty: p.qty, dock: d.dock, quote: p.quote, source: p.source.type });
    }
    const firstPromise = line.firstPromise || (newDock ? { dock: newDock, at: today } : null);
    changes.push({ no: line.no, before, after: plan, slipped, prevDock, newDock, text: describePlan(line, plan, today) });
    return { ...line, plan, promises: promises.slice(-PROMISE_CAP), slips: (line.slips || 0) + (slipped ? 1 : 0), firstPromise };
  });
  let out = { ...po, lines };
  if (changes.length) {
    out = addLog(out, {
      at: new Date().toISOString(), day: today, kind: 'statement', by: source.name || 'Supplier', source: source.type || 'email',
      text: changes.map((c) => `Line ${c.no}: ${c.text}${c.slipped ? ` (moved from ${fmt(c.prevDock, today)})` : ''}`).join(' · '),
      undo: { lines: Object.fromEntries(changes.map((c) => [String(c.no), c.before])) },
    });
  }
  return { po: out, changes };
}

/**
 * Records a receipt. Consumes the earliest plan parts, and returns the history pairs the supplier
 * record learns from: order→receipt (first receipt of the line) and first promise→receipt.
 */
export function receive(po, no, qty, date, meta = {}) {
  let learned = { lead: null, slip: null };
  const lines = (po.lines || []).map((line) => {
    if (String(line.no) !== String(no)) return line;
    const amount = Math.min(qty ?? openQty(line), openQty(line));
    if (amount <= 0) return line;
    const first = !(line.receipts || []).length;
    let left = amount;
    const plan = [];
    for (const p of line.plan || []) {
      if (left <= 0 || p.qty == null) {
        plan.push(p);
        if (p.qty == null) left = 0;
        continue;
      }
      if (p.qty <= left) { left -= p.qty; continue; }
      plan.push({ ...p, qty: p.qty - left });
      left = 0;
    }
    const received = (line.received || 0) + amount;
    const complete = received >= (line.qty || 0);
    if (first && po.orderDate) learned.lead = { order: po.orderDate, receipt: date };
    if (first && line.firstPromise?.dock) learned.slip = { promised: line.firstPromise.dock, received: date };
    return {
      ...line,
      received,
      receipts: [...(line.receipts || []), { date, qty: amount, by: meta.by || null }],
      plan: complete ? [] : plan,
    };
  });
  let out = { ...po, lines };
  out = addLog(out, {
    at: new Date().toISOString(), day: date, kind: 'receipt', by: meta.by || 'Buyer', source: meta.source || 'manual',
    text: `Line ${no}: received ${qty != null ? Number(qty).toLocaleString('en-US') : 'all'} on ${fmt(date)}`,
    undo: { lines: { [String(no)]: clone((po.lines || []).find((l) => String(l.no) === String(no))) }, whole: true },
  });
  return { po: out, learned };
}

/** Reverts one log entry (statements restore the old plans; receipts restore the whole line). */
export function undo(po, logId) {
  const entry = (po.log || []).find((e) => e.id === logId);
  if (!entry?.undo) return { po, ok: false };
  const lines = (po.lines || []).map((line) => {
    const saved = entry.undo.lines?.[String(line.no)];
    if (saved === undefined) return line;
    return entry.undo.whole ? clone(saved) : { ...line, plan: clone(saved) };
  });
  const log = (po.log || []).map((e) => (e.id === logId ? { ...e, undone: true, undo: null } : e));
  return { po: { ...po, lines, log }, ok: true };
}
