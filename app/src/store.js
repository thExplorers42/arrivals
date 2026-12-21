// Where Arrivals keeps things:
// - each PO lives on its request as the issue property `arrivals` (indexed for JQL);
// - settings, supplier records and per-PO locks live in Forge KVS.
import { kvs, WhereConditions } from '@forge/kvs';
import { getProperty, setProperty } from './jira.js';
import { assessPO } from './core/plan.js';
import { isReliable, leadStats, slipStats } from './core/stats.js';
import { todayIn } from './core/dates.js';
import { DEFAULT_POLICY } from './core/rules.js';

export const PROP = 'arrivals';
const HISTORY_CAP = 200;

export const DEFAULT_SETTINGS = {
  sendAs: 'buyer', // 'buyer' (offline impersonation, with a disclosure footer) or 'app'
  readBack: true,
  workHours: [8, 17],
  timezone: 'UTC',
  policy: DEFAULT_POLICY,
  holidays: [],
};

export async function getSettings() {
  const s = await kvs.get('settings');
  return s ? { ...DEFAULT_SETTINGS, ...s, policy: { ...DEFAULT_POLICY, ...(s.policy || {}) } } : null;
}

export async function saveSettings(patch) {
  const cur = (await kvs.get('settings')) || {};
  const next = { ...cur, ...patch, updatedAt: new Date().toISOString() };
  await kvs.set('settings', next);
  return getSettings();
}

export const today = (settings) => todayIn(settings?.timezone || 'UTC');

// ---------- suppliers ----------
export const getSupplier = async (key) => (key ? (await kvs.get(`supplier:${key}`)) || null : null);

export function withStats(s) {
  const lead = leadStats(s.history?.leads || []);
  const slip = slipStats(s.history?.slips || []);
  return { ...s, stats: { lead, slip, reliable: isReliable(slip) } };
}

export async function saveSupplier(s) {
  const out = withStats({ ...s, updatedAt: new Date().toISOString() });
  await kvs.set(`supplier:${s.key}`, out);
  return out;
}

export async function listSuppliers() {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('supplier:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

/** Adds what a receipt taught us (order→receipt, promise→receipt) to the supplier record. */
export async function learn(key, learned) {
  const s = await getSupplier(key);
  if (!s || (!learned?.lead && !learned?.slip)) return s;
  const history = { leads: [...(s.history?.leads || [])], slips: [...(s.history?.slips || [])] };
  if (learned.lead) history.leads.push({ ...learned.lead, source: 'arrivals', ref: learned.ref || null });
  if (learned.slip) history.slips.push({ ...learned.slip, source: 'arrivals', ref: learned.ref || null });
  history.leads = history.leads.slice(-HISTORY_CAP);
  history.slips = history.slips.slice(-HISTORY_CAP);
  return saveSupplier({ ...s, history });
}

/** Forgets what one receipt taught (when that receipt is undone). */
export async function unlearn(key, ref) {
  const s = await getSupplier(key);
  if (!s || !ref) return s;
  const keep = (x) => x.ref !== ref;
  return saveSupplier({ ...s, history: { leads: (s.history?.leads || []).filter(keep), slips: (s.history?.slips || []).filter(keep) } });
}

/** What the engine needs to know about a supplier. */
export function supplierCtx(s, fallbackName) {
  const st = s?.stats || withStats(s || {}).stats;
  return {
    key: s?.key, name: s?.name || fallbackName || 'The supplier', transitDays: s?.transitDays ?? 2,
    lead: st.lead, slip: st.slip, reliable: st.reliable, locale: s?.locale || 'en-GB',
  };
}

// ---------- POs ----------
export const loadPO = (issueKey) => getProperty(issueKey, PROP);

/** Expected dates and risk as of today (screens and actions read through this, so nothing shown is stale). */
export function reassess(po, st, sup) {
  if (!po) return po;
  const assessed = assessPO(po, { today: today(st), holidays: st?.holidays || [], supplier: supplierCtx(sup, po.supplierName) });
  assessed.mode = assessed.agent?.mode || 'auto';
  assessed.needsYou = Boolean(assessed.agent?.needsYou);
  return assessed;
}

/** Recomputes expected dates and risk, then writes the PO back to its request. */
export async function savePO(issueKey, po, { settings, supplier } = {}) {
  const st = settings || (await getSettings());
  const sup = supplier || (await getSupplier(po.supplierKey));
  const assessed = reassess(po, st, sup);
  assessed.updatedAt = new Date().toISOString();
  await setProperty(issueKey, PROP, assessed);
  return assessed;
}

// ---------- per-PO lock (the comment trigger, the hourly run and the UI can touch the same PO) ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function withLock(issueKey, fn, { waitMs = 15000 } = {}) {
  const key = `lock:${issueKey}`;
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      await kvs.set(key, { at: Date.now() }, { keyPolicy: 'FAIL_IF_EXISTS', ttl: { value: 90, unit: 'SECONDS' } });
      break;
    } catch (e) {
      const stale = await kvs.get(key).catch(() => null);
      if (stale?.at && Date.now() - stale.at > 90000) {
        await kvs.delete(key).catch(() => {});
        continue;
      }
      if (Date.now() > deadline) throw new Error(`PO ${issueKey} is busy, try again in a moment`);
      await sleep(400 + Math.random() * 400);
    }
  }
  try {
    return await fn();
  } finally {
    await kvs.delete(key).catch(() => {});
  }
}

// ---------- first-run tour (which screens each person has seen it on) ----------
export const TOUR_SCREENS = ['list', 'panel', 'setup'];

/** True until this person has finished or skipped the tour on this screen. Storage trouble never opens it. */
export async function tourPending(accountId, screen) {
  if (!accountId || !TOUR_SCREENS.includes(screen)) return false;
  try {
    return !(await kvs.get(`tour:${accountId}`))?.[screen];
  } catch (e) {
    return false;
  }
}

export async function markTourSeen(accountId, screen) {
  if (!accountId || !TOUR_SCREENS.includes(screen)) return false;
  const key = `tour:${accountId}`;
  await kvs.set(key, { ...((await kvs.get(key)) || {}), [screen]: new Date().toISOString() });
  return true;
}

// ---------- usage log (LLM tokens per day, for the rate limit and the setup page) ----------
export async function recordUsage(usage) {
  const day = new Date().toISOString().slice(0, 10);
  const key = `usage:${day}`;
  const cur = (await kvs.get(key)) || { calls: 0, input: 0, output: 0 };
  const next = { calls: cur.calls + 1, input: cur.input + (usage?.input_tokens || 0), output: cur.output + (usage?.output_tokens || 0) };
  await kvs.set(key, next, { ttl: { value: 40, unit: 'DAYS' } });
  return next;
}

export async function usageToday() {
  return (await kvs.get(`usage:${new Date().toISOString().slice(0, 10)}`)) || { calls: 0, input: 0, output: 0 };
}
