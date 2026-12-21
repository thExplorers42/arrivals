// Rovo actions, also exposed as MCP tools. Reads run as the calling user, so JQL permissions apply:
// nobody sees a PO through Rovo or MCP that they couldn't open in Jira.
import { myself, search } from './jira.js';
import { getSettings, listSuppliers, reassess, today } from './store.js';
import { addElsewhereReply, runAgent } from './agent.js';
import { hasAgentPermission, isAgent } from './setup.js';
import { promisedText, supplierRecordText } from './view.js';
import { addWorkdays, fmt, isISO } from './core/dates.js';

const n = (x) => Number(x).toLocaleString('en-US');
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const matches = (hay, needle) => !needle || norm(hay).includes(norm(needle));

async function openPOs(st, { as = 'user', includeDone = false } = {}) {
  // `as` is 'user' for Rovo and MCP calls; the development web trigger passes an account id.
  const jql = `project = "${st.projectKey}" AND issue.property[arrivals].po IS NOT EMPTY${includeDone ? '' : ' AND arrivalsRisk in (late, atRisk, unknown, onTrack)'} ORDER BY arrivalsNeed ASC`;
  const [issues, suppliers] = await Promise.all([search(jql, ['summary'], { max: 500, as, properties: ['arrivals'] }), listSuppliers()]);
  const byKey = Object.fromEntries(suppliers.map((s) => [s.key, s]));
  return issues.filter((i) => i.properties?.arrivals).map((i) => ({ key: i.key, po: reassess(i.properties.arrivals, st, byKey[i.properties.arrivals.supplierKey]) }));
}

/** Finds a PO by request key, full PO number, or (if unique) its last 4+ digits. */
function findPO(all, q) {
  const s = String(q || '').trim().replace(/^po\s*#?\s*/i, '');
  if (!s) return null;
  const exact = all.find((x) => x.key.toLowerCase() === s.toLowerCase() || x.po.number === s);
  if (exact) return exact;
  if (/^\d{4,}$/.test(s)) {
    const m = all.filter((x) => String(x.po.number).endsWith(s));
    if (m.length === 1) return m[0];
  }
  return null;
}

const lineFacts = (key, po, l, t) => ({
  request: key, po: po.number, supplier: po.supplierName, line: l.no, material: l.description,
  quantity: `${n(l.qty)} ${l.uom || ''}`.trim(), neededFor: l.neededFor || null,
  needed: l.need, neededText: fmt(l.need, t),
  promised: promisedText(l, t),
  supplierSaid: (l.plan || []).map((p) => p.quote).filter(Boolean),
  expected: l.expected?.date || null, expectedText: l.expected?.date ? fmt(l.expected.date, t) : 'no estimate',
  status: l.risk === 'late' ? `late by ${l.daysLate} working days` : l.risk,
  why: (l.parts || []).map((p) => p.why).filter(Boolean),
  handledBy: po.agent?.needsYou ? `buyer (needs a decision: ${po.agent.reason})` : po.agent?.mode === 'buyer' ? (po.agent.takenBy ? `${po.agent.takenBy} (buyer)` : 'buyer') : 'Arrivals',
});

const notSetUp = { error: 'Arrivals is not set up on this site yet. An admin can set it up under Jira settings > Apps > Arrivals setup.' };

/** Late or at-risk lines, optionally needed within N working days, for one supplier or material. */
export async function lateLines(payload, context, opts = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const t = today(st);
  const within = Number(payload?.withinWorkingDays) > 0 ? addWorkdays(t, Number(payload.withinWorkingDays), st.holidays || []) : null;
  const out = [];
  for (const { key, po } of await openPOs(st, opts)) {
    if (!matches(po.supplierName, payload?.supplier)) continue;
    for (const l of po.lines || []) {
      if (!['late', 'atRisk'].includes(l.risk)) continue;
      if (within && l.need > within) continue;
      if (!matches(`${l.description} ${l.material}`, payload?.material)) continue;
      out.push(lineFacts(key, po, l, t));
    }
  }
  console.log('action late-lines', JSON.stringify({ results: out.length, within: payload?.withinWorkingDays || null, supplier: payload?.supplier || null }));
  return { today: t, count: out.length, lines: out, note: 'expected = the supplier\'s promise adjusted by how they kept past promises; needed = date at our dock.' };
}

/** Everything about one PO: lines, the supplier's own words, expected dates, who is handling it. */
export async function poStatus(payload, context, opts = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const t = today(st);
  const q = String(payload?.po || '').trim();
  const all = await openPOs(st, { ...opts, includeDone: true });
  const hit = findPO(all, q);
  console.log('action po-status', JSON.stringify({ found: Boolean(hit) }));
  if (!hit) return { error: `No PO ${q} found that you can see.` };
  const { key, po } = hit;
  return {
    request: key, po: po.number, supplier: po.supplierName, contact: po.contact?.name || null, ordered: po.orderDate,
    summary: po.summary?.text, lines: po.lines.map((l) => lineFacts(key, po, l, t)),
    recentActivity: (po.log || []).slice(-5).map((e) => `${e.day || ''} ${e.by}: ${e.text}`),
  };
}

/** How a supplier keeps promises and how long they usually take. */
export async function supplierRecord(payload) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const sups = await listSuppliers();
  const s = sups.find((x) => matches(x.name, payload?.supplier));
  console.log('action supplier-record', JSON.stringify({ found: Boolean(s) }));
  if (!s) return { error: `No supplier matching "${payload?.supplier}". Known: ${sups.map((x) => x.name).join(', ')}` };
  const { lead, slip, reliable } = s.stats || {};
  return {
    supplier: s.name, supplies: s.what || s.category, transitDays: s.transitDays,
    orderToReceiptDays: lead?.n ? { median: lead.p50, p20: lead.p20, p80: lead.p80, orders: lead.n } : null,
    promises: slip?.n ? { recorded: slip.n, late: slip.late, keptRate: slip.keptRate, medianDaysLate: slip.median > 0 ? Math.round(slip.median) : 0 } : null,
    inWords: (() => { const w = supplierRecordText({ ...(s.stats || {}), transitDays: s.transitDays }); return w ? [w.kept, w.usual].filter(Boolean) : []; })(),
    keepsPromises: reliable, recheckLeadWorkingDays: reliable ? st.policy?.recheckReliable ?? 3 : st.policy?.recheckUnreliable ?? 7,
  };
}

/** Expected arrivals between two dates (defaults: today to 5 working days ahead). */
export async function arriving(payload, context, opts = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const t = today(st);
  const from = isISO(payload?.from) ? payload.from : t;
  const to = isISO(payload?.to) ? payload.to : addWorkdays(t, 5, st.holidays || []);
  const out = [];
  for (const { key, po } of await openPOs(st, opts)) {
    for (const l of po.lines || []) {
      for (const p of l.parts || []) {
        if (p.expected && p.expected >= from && p.expected <= to) out.push({ ...lineFacts(key, po, l, t), quantityInDelivery: p.qty != null ? `${n(p.qty)} ${l.uom}` : 'all open', arrivesAround: p.expected, dock: p.dock });
      }
    }
  }
  out.sort((a, b) => (a.arrivesAround < b.arrivesAround ? -1 : 1));
  console.log('action arriving', JSON.stringify({ from, to, results: out.length }));
  return { from, to, count: out.length, deliveries: out };
}

/** Records what a supplier said by phone, text or email ("Hollis just called: the rest ships Monday"). */
export async function logSupplierUpdate(payload, context, opts = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const q = String(payload?.po || '').trim();
  const all = await openPOs(st, opts);
  const hit = findPO(all, q);
  if (!hit) return { error: `No open PO ${q} found that you can see.` };
  const text = String(payload?.text || '').trim();
  if (!text) return { error: 'Say what the supplier said.' };
  const how = ['phone', 'email', 'text', 'meeting'].includes(payload?.how) ? payload.how : 'phone';
  const who = await myself(opts.as || 'user').catch(() => null);
  const r = await addElsewhereReply(hit.key, { text, how, user: { accountId: who?.accountId, displayName: `${who?.displayName || 'A teammate'} via ${opts.via === 'mcp' ? 'an AI assistant' : 'Rovo'}` }, as: opts.as || 'user' });
  console.log('action log-supplier-update', JSON.stringify({ step: r.step, changes: r.changes?.length || 0 }));
  const did = {
    readBack: 'Arrivals confirmed the recorded dates to the supplier in writing.',
    followUp: 'Arrivals confirmed what was noted and asked the supplier about the lines that still have no date.',
    handToBuyer: 'Arrivals handed the PO to the buyer with a note saying why.',
    buyerHandling: `${r.po?.agent?.takenBy || 'The buyer'} is handling this PO, so Arrivals recorded the update and wrote nothing to the supplier.`,
    none: 'Arrivals recorded the update. Nothing else was needed.',
  }[r.step] || r.step;
  // The lines as they stand now, so the answer gives Arrivals' expected date and not the supplier's own.
  const po = r.po ? reassess(r.po, st, (await listSuppliers()).find((x) => x.key === r.po.supplierKey)) : null;
  const lines = (po?.lines || []).filter((l) => l.expected?.date).map((l) => {
    const { line, material, neededText, promised, expectedText, status } = lineFacts(hit.key, po, l, today(st));
    return { line, material, neededText, promised, expectedText, status };
  });
  return { request: hit.key, recorded: r.changes, lines, whatArrivalsDid: did, reason: r.reason, needsBuyer: r.needsHuman, why: r.reasons };
}

/** Asks the supplier now (or re-checks), as the buyer, through the JSM thread. */
/**
 * Who may make Arrivals write to a supplier now: the buyer, or someone JSM counts as an agent in the project.
 * Returns { who, role } or { who, error }. `as` is 'user' (the person calling), or an account id in tests.
 */
export async function mayWriteToSupplier(st, as = 'user') {
  const who = await myself(as).catch(() => null);
  if (!who?.accountId) return { error: "Arrivals couldn't tell who is asking, so it won't write to the supplier." };
  if (who.accountId === st?.buyer?.accountId) return { who, role: 'buyer' };
  const agent = await hasAgentPermission(st?.projectKey, as)
    .catch(() => isAgent(st?.projectKey, who.accountId))
    .catch(() => false);
  if (agent) return { who, role: 'service team member' };
  return { who, error: `Only the buyer or someone on the ${st?.projectKey} service team can write to a supplier. Ask ${st?.buyer?.name || 'the buyer'} instead.` };
}

export async function askSupplierNow(payload, context, opts = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return notSetUp;
  const q = String(payload?.po || '').trim();
  const hit = findPO(await openPOs(st, opts), q);
  if (!hit) return { error: `No open PO ${q} found that you can see.` };
  // Writing to a supplier is for the buyer or their service team, and it goes out from the person who asked.
  const asker = await mayWriteToSupplier(st, opts.as || 'user');
  if (asker.error) {
    console.log('action ask-supplier-now', JSON.stringify({ refused: asker.who ? 'not the buyer or on the service team' : 'caller unknown', via: opts.via || null }));
    return { error: asker.error };
  }
  const { who } = asker;
  if (hit.po.agent?.mode === 'buyer') return { error: `${hit.po.agent?.takenBy || 'The buyer'} is handling PO ${hit.po.number}; Arrivals won't write to the supplier until it is handed back.` };
  const via = opts.via === 'mcp' ? 'an AI assistant' : opts.via === 'rovo' ? 'Rovo' : null;
  const r = await runAgent(hit.key, { trigger: 'askNow', by: { accountId: who.accountId, name: who.displayName, via } });
  console.log('action ask-supplier-now', JSON.stringify({ action: r.action, by: asker.role, via: opts.via || null }));
  return { request: hit.key, did: r.action, reason: r.reason, from: who.displayName };
}
