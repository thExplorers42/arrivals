// "Update from open-PO report": the buyer pastes the open-PO report their ERP already produces.
// Preview first (nothing changes), then apply in short steps so each call stays well under the
// resolver time limit. New POs become requests; Arrivals asks their suppliers in the next hourly run,
// inside working hours, like any other new PO.
import { kvs } from '@forge/kvs';
import { search } from './jira.js';
import { getSettings, getSupplier, learn, listSuppliers, loadPO, savePO, saveSupplier, today, withLock } from './store.js';
import { createRequest, ensureCustomer, ensureOrganization, poDescription, poSummary } from './setup.js';
import { COLUMN_LABELS, REQUIRED, diffReport, parseReport } from './core/report.js';
import { addLog, receive } from './core/apply.js';
import { addWorkdays, fmt } from './core/dates.js';

const STEP_MS = 15000;
const n = (x) => Number(x).toLocaleString('en-US');

async function trackedPOs(st) {
  const issues = await search(`project = "${st.projectKey}" AND arrivalsPO IS NOT EMPTY`, ['summary'], { max: 2000, properties: ['arrivals'] });
  return issues.filter((i) => i.properties?.arrivals).map((i) => {
    const po = i.properties.arrivals;
    return {
      key: i.key, number: String(po.number), supplierKey: po.supplierKey, supplierName: po.supplierName, done: po.summary?.risk === 'done',
      lines: (po.lines || []).map((l) => ({ no: l.no, qty: l.qty, uom: l.uom || '', received: l.received || 0, need: l.need, description: l.description, done: l.risk === 'done' })),
    };
  });
}

const u = (c) => (c.uom ? ` ${c.uom}` : '');
const changeText = (c, t) => {
  switch (c.field) {
    case 'need': return `Line ${c.no}: needed ${fmt(c.to, t)} (was ${fmt(c.from, t)})`;
    case 'qty': return `Line ${c.no}: quantity ${n(c.to)}${u(c)} (was ${n(c.from)})`;
    case 'received': return `Line ${c.no}: ${n(c.to - c.from)}${u(c)} delivered per the report`;
    default: return c.text;
  }
};

/** Text from a FilePicker upload (a data: URL or base64). Only text files: CSV, TSV, TXT. */
export function decodeUpload(data) {
  const raw = String(data || '');
  const b64 = raw.startsWith('data:') ? raw.slice(raw.indexOf(',') + 1) : raw;
  const buf = Buffer.from(b64, 'base64');
  if (buf.length > 2_000_000) throw new Error('That file is over 2 MB. Export only the open lines and try again.');
  if (buf.subarray(0, 4).toString('hex') === '504b0304') throw new Error('That looks like an Excel workbook. Save it as CSV (or copy the rows) and try again.');
  let text = buf.toString('utf8');
  if (text.includes('\uFFFD')) text = buf.toString('latin1');
  return text;
}

/** Parses and compares; stores the plan for apply. Changes nothing in Jira. */
export async function previewImport({ text, dateOrder, user, sample = false }) {
  const st = await getSettings();
  if (!st?.setupDone) throw new Error('Set up Arrivals first (Jira settings, Apps, Arrivals setup).');
  const t = today(st);
  const report = parseReport(text, { dateOrder });
  if (report.missing?.length) {
    return {
      ok: false,
      missing: report.missing.map((f) => COLUMN_LABELS[f]),
      found: Object.keys(report.columns || {}).map((f) => COLUMN_LABELS[f]),
      problems: report.problems,
    };
  }
  const diff = diffReport(report, await trackedPOs(st), await listSuppliers());
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  await kvs.set(`import:${id}`, { at: new Date().toISOString(), by: user?.accountId || null, sample: Boolean(sample), diff }, { ttl: { value: 1, unit: 'DAYS' } });
  return {
    ok: true, id, rowCount: report.rowCount, poCount: report.pos.length,
    dateOrder: report.dateOrder, dateOrderGuessed: report.dateOrderGuessed,
    columns: Object.keys(report.columns).map((f) => COLUMN_LABELS[f]),
    newPOs: diff.newPOs.map((p) => ({
      number: p.number, supplier: p.supplierName, newSupplier: Boolean(p.newSupplier), lines: p.lines.length,
      firstNeed: fmt(p.lines.map((l) => l.need).sort()[0], t), confirmed: p.lines.some((l) => l.confirmed),
    })),
    newSuppliers: diff.newSuppliers.map((s) => ({ name: s.name, contact: s.contactName })),
    changes: diff.changes.map((c) => ({ key: c.key, number: c.number, text: changeText(c, t) })),
    missing: diff.missing,
    unknownSuppliers: diff.unknownSuppliers,
    problems: report.problems,
    required: REQUIRED.map((f) => COLUMN_LABELS[f]),
  };
}

function lineRecord(l, t) {
  const received = l.open != null ? Math.max(0, l.qty - l.open) : 0;
  const plan = l.confirmed ? [{ qty: null, kind: 'dock', date: l.confirmed, window: null, tracking: null, quote: null, at: t, source: { type: 'report', by: 'Open-PO report' } }] : [];
  return {
    no: l.no, description: l.description, material: l.material || null, qty: l.qty, uom: l.uom || '', need: l.need, neededFor: l.neededFor || null,
    received, receipts: received ? [{ date: t, qty: received, by: 'Open-PO report' }] : [], plan,
    ...(l.confirmed ? { firstPromise: { dock: l.confirmed, at: t } } : {}),
  };
}

async function createSupplier(s, st, sample) {
  const existing = await getSupplier(s.key);
  if (existing?.contacts?.length) return existing;
  const orgId = await ensureOrganization(s.name, st.serviceDeskId);
  const accountId = await ensureCustomer({ email: s.email, displayName: s.contactName }, st.serviceDeskId, orgId);
  return saveSupplier({
    key: s.key, name: s.name, orgId: String(orgId), serviceDeskId: st.serviceDeskId, contacts: [{ accountId, name: s.contactName }],
    transitDays: 2, history: { leads: [], slips: [] }, source: 'report', ...(sample ? { sample: true } : {}),
  });
}

async function createPO(p, st, t, who, sample) {
  const found = await search(`project = "${st.projectKey}" AND arrivalsPO = "${p.number}"`, ['summary'], { max: 1 });
  if (found[0]) return { key: found[0].key, existed: true };
  const sup = await getSupplier(p.supplierKey);
  if (!sup?.contacts?.length) throw new Error(`No contact for ${p.supplierName}`);
  const contact = sup.contacts[0];
  const po = { number: p.number, supplierName: sup.name, orderDate: p.orderDate || null, lines: p.lines };
  const key = await createRequest({ serviceDeskId: st.serviceDeskId, requestTypeId: st.requestTypeId, summary: poSummary(p.number, sup.name), description: poDescription(po, t, sample) });
  let rec = {
    v: 1, po: p.number, number: p.number, supplierKey: sup.key, supplierName: sup.name, orderDate: p.orderDate || null,
    buyer: st.buyer, contact: { accountId: contact.accountId, name: contact.name }, lines: p.lines.map((l) => lineRecord(l, t)),
    agent: { mode: 'auto' }, log: [], ...(sample ? { sample: true } : {}),
  };
  rec = addLog(rec, { at: new Date().toISOString(), day: t, kind: 'import', by: who, text: `Added from the open-PO report${p.lines.some((l) => l.confirmed) ? ' (with the confirmed dates in it)' : ''}` });
  await savePO(key, rec, { settings: st, supplier: sup });
  return { key };
}

async function updatePO(key, items, st, t, who) {
  return withLock(key, async () => {
    let po = await loadPO(key);
    if (!po) return { key, skipped: true };
    const notes = [];
    for (const c of items) {
      if (c.field === 'receiveAll') {
        for (const l of po.lines.filter((x) => (x.qty || 0) > (x.received || 0))) {
          const r = receive(po, l.no, null, t, { by: who, source: 'report' });
          po = r.po;
          await learn(po.supplierKey, { ...r.learned, ref: po.log?.at(-1)?.id });
        }
        continue;
      }
      if (c.field === 'received') {
        const line = po.lines.find((l) => Number(l.no) === Number(c.no));
        const amount = c.to - (line?.received || 0);
        if (line && amount > 0) {
          const r = receive(po, c.no, amount, t, { by: who, source: 'report' });
          po = r.po;
          await learn(po.supplierKey, { ...r.learned, ref: po.log?.at(-1)?.id });
        }
        continue;
      }
      if (c.field === 'newLine') {
        if (!po.lines.some((l) => Number(l.no) === Number(c.no))) po = { ...po, lines: [...po.lines, lineRecord(c.line, t)] };
        notes.push(c.text);
        continue;
      }
      po = { ...po, lines: po.lines.map((l) => (Number(l.no) === Number(c.no) ? { ...l, [c.field]: c.to } : l)) };
      notes.push(changeText(c, t));
    }
    if (notes.length) po = addLog(po, { at: new Date().toISOString(), day: t, kind: 'import', by: who, text: `Open-PO report: ${notes.join('; ')}` });
    await savePO(key, po, { settings: st });
    return { key };
  });
}

/** Applies a previewed import from step `from`. Returns { next, done, results }. Re-running a step is safe. */
export async function applyImport({ id, from = 0, receiveMissing = false, user }) {
  const plan = await kvs.get(`import:${id}`);
  if (!plan) throw new Error('This preview has expired. Paste the report again.');
  const st = await getSettings();
  const t = today(st);
  const who = user?.displayName || 'Buyer';
  const byKey = new Map();
  for (const c of plan.diff.changes) byKey.set(c.key, [...(byKey.get(c.key) || []), c]);
  if (receiveMissing) for (const m of plan.diff.missing) byKey.set(m.key, [...(byKey.get(m.key) || []), { field: 'receiveAll' }]);
  const ops = [
    ...plan.diff.newSuppliers.map((s) => ({ kind: 'supplier', s })),
    ...plan.diff.newPOs.map((p) => ({ kind: 'po', p })),
    ...[...byKey.entries()].map(([key, items]) => ({ kind: 'update', key, items })),
  ];
  const started = Date.now();
  const results = [];
  let i = from;
  for (; i < ops.length && Date.now() - started < STEP_MS; i += 1) {
    const op = ops[i];
    try {
      if (op.kind === 'supplier') { await createSupplier(op.s, st, plan.sample); results.push({ ok: true, text: `Added supplier ${op.s.name}` }); }
      if (op.kind === 'po') { const r = await createPO(op.p, st, t, who, plan.sample); results.push({ ok: true, key: r.key, text: r.existed ? `PO ${op.p.number} was already tracked` : `Created ${r.key} for PO ${op.p.number}` }); }
      if (op.kind === 'update') { await updatePO(op.key, op.items, st, t, who); results.push({ ok: true, key: op.key, text: `Updated ${op.key}` }); }
    } catch (e) {
      console.log('import step failed', JSON.stringify({ kind: op.kind, error: e.message }));
      results.push({ ok: false, text: `${op.kind === 'po' ? `PO ${op.p.number}` : op.kind === 'supplier' ? op.s.name : op.key}: ${e.message}` });
    }
  }
  const done = i >= ops.length;
  if (done) await kvs.delete(`import:${id}`);
  return { next: done ? null : i, total: ops.length, done, results };
}

// ---------- a sample report, built from the sample project as it is today ----------
const dmy = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');
const SAP_UNITS = { pcs: 'ST', kg: 'KG', L: 'L' };
const NEW_SAMPLE_POS = ['4500018431', '4500018432', '4500018433'];

/**
 * What an SAP ME2N export of the sample plant's open POs would look like today: every open sample line,
 * one need date brought forward by planning, one partial delivery, two new POs for known suppliers, and
 * one PO from a supplier Arrivals doesn't know yet (with a contact email at a reserved example domain).
 */
export async function sampleReport() {
  const st = await getSettings();
  if (!st?.setupDone) throw new Error('Set up the sample project first.');
  const t = today(st);
  const tracked = (await search(`project = "${st.projectKey}" AND arrivalsPO IS NOT EMPTY`, ['summary'], { max: 200, properties: ['arrivals'] }))
    .map((i) => i.properties?.arrivals).filter((po) => po?.sample && po.summary?.risk !== 'done' && !NEW_SAMPLE_POS.includes(String(po.number)))
    .sort((a, b) => String(a.number).localeCompare(String(b.number)));
  const header = ['Purchasing Document', 'Item', 'Name of Vendor', 'Short Text', 'Order Quantity', 'Order Unit', 'Delivery date', 'Still to be delivered (qty)', 'Document Date', 'Supplier email'];
  const rows = [];
  let movedNeed = false;
  let partDelivered = false;
  for (const po of tracked) {
    for (const l of po.lines.filter((x) => (x.qty || 0) > (x.received || 0))) {
      let need = l.need;
      let open = l.qty - (l.received || 0);
      if (!movedNeed && po.supplierKey === 'valmont' && po.number === '4500018398') { need = addWorkdays(l.need, -2, st.holidays || []); movedNeed = true; }
      if (!partDelivered && po.supplierKey === 'brenner' && !(l.received > 0)) { open = Math.round(l.qty / 2); partDelivered = true; }
      rows.push([po.number, String(l.no).padStart(5, '0'), po.supplierName, l.description, l.qty, SAP_UNITS[l.uom] || l.uom || '', dmy(need), open, dmy(po.orderDate), '']);
    }
  }
  const later = (wd) => dmy(addWorkdays(t, wd, st.holidays || []));
  rows.push(['4500018431', '00010', 'Hollis Can Co.', '5 L open-top tin, lacquered', 3000, 'ST', later(24), 3000, dmy(t), '']);
  rows.push(['4500018431', '00020', 'Hollis Can Co.', '5 L lid for open-top tin', 3000, 'ST', later(24), 3000, dmy(t), '']);
  rows.push(['4500018432', '00010', 'Northgate Labels', 'Label, Interior Matt White 5 L', 12000, 'ST', later(15), 12000, dmy(t), '']);
  rows.push(['4500018433', '00010', 'Kestrel Drum Works', '200 L open-head steel drum, lined', 60, 'ST', later(18), 60, dmy(t), 'orders@kestrel-drum.example.com']);
  return { text: [header, ...rows].map((r) => r.join('\t')).join('\n'), rows: rows.length };
}
