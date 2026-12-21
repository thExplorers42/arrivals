// Reading an open-PO report (the list every ERP can export: SAP ME2N/ME2L, Oracle, NetSuite, Excel)
// and comparing it with what Arrivals tracks. Pure code, no Forge imports, so it can be unit-tested.
//
// Input is text: a CSV file's contents, or rows copied from Excel (tab-separated). The first row is the
// header. Columns are recognised by common names; only PO, supplier, description, quantity and the
// delivery (need) date are required.
import { addDays, isISO } from './dates.js';

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Header names Arrivals understands (compared after norm()). SAP's English ME2N/ME2L labels come first.
const COLUMNS = {
  po: ['purchasing document', 'purchasing doc', 'purch doc', 'purchase order', 'purchase order number', 'po', 'po number', 'po no', 'po nbr', 'order number', 'order no', 'ebeln'],
  line: ['item', 'po item', 'line', 'line number', 'line no', 'item number', 'item no', 'position', 'pos', 'ebelp'],
  supplier: ['vendor name', 'supplier name', 'name of vendor', 'name of supplier', 'vendor', 'supplier', 'vendor supplying plant', 'supplier supplying plant'],
  supplierEmail: ['supplier email', 'vendor email', 'supplier e mail', 'vendor e mail', 'contact email', 'email', 'e mail'],
  contactName: ['supplier contact', 'vendor contact', 'contact name', 'contact person', 'contact'],
  description: ['short text', 'material description', 'item description', 'description', 'item text', 'txz01'],
  material: ['material', 'material number', 'part number', 'item code', 'sku', 'matnr'],
  qty: ['order quantity', 'po quantity', 'ordered quantity', 'quantity', 'qty', 'menge'],
  open: ['still to be delivered qty', 'still to be delivered', 'open quantity', 'open qty', 'qty open', 'quantity open', 'to be delivered', 'remaining quantity', 'balance'],
  uom: ['order unit', 'order unit of measure', 'unit of measure', 'unit', 'uom', 'oun', 'meins'],
  need: ['delivery date', 'need date', 'needed by', 'needed', 'required date', 'requested delivery date', 'requested date', 'stat rel del date', 'due date', 'eindt'],
  confirmed: ['confirmed delivery date', 'confirmed date', 'confirmation date', 'promised date', 'acknowledged date'],
  orderDate: ['document date', 'order date', 'po date', 'created on', 'creation date', 'bedat'],
  neededFor: ['needed for', 'requirement', 'production order', 'work order'],
};
export const REQUIRED = ['po', 'supplier', 'description', 'qty', 'need'];
export const COLUMN_LABELS = {
  po: 'PO', line: 'Item', supplier: 'Supplier', supplierEmail: 'Supplier email', contactName: 'Contact', description: 'Description',
  material: 'Material', qty: 'Quantity', open: 'Open quantity', uom: 'Unit', need: 'Delivery date', confirmed: 'Confirmed date',
  orderDate: 'Order date', neededFor: 'Needed for',
};

const UNITS = { st: 'pcs', pc: 'pcs', pcs: 'pcs', ea: 'pcs', each: 'pcs', kg: 'kg', g: 'g', l: 'L', ltr: 'L', m: 'm', to: 't', t: 't', bag: 'bags', drm: 'drums', ibc: 'IBCs' };

// ---------- text → rows ----------
export function splitRows(text) {
  const src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const first = src.split('\n').find((l) => l.trim()) || '';
  const delim = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delim) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return { delim, rows: rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== '')) };
}

export function mapColumns(header) {
  const cols = {};
  const names = header.map(norm);
  // Exact names first (in the order listed), then "starts with" for long SAP labels such as "Still to be delivered (qty)".
  for (const [field, syns] of Object.entries(COLUMNS)) {
    for (const s of syns) {
      const i = names.findIndex((h, idx) => h === s && !Object.values(cols).includes(idx));
      if (i >= 0) { cols[field] = i; break; }
    }
  }
  for (const [field, syns] of Object.entries(COLUMNS)) {
    if (cols[field] != null) continue;
    const i = names.findIndex((h, idx) => !Object.values(cols).includes(idx) && syns.some((s) => s.length > 4 && h.startsWith(s)));
    if (i >= 0) cols[field] = i;
  }
  // A lone "Material" column is the description when no text column exists.
  if (cols.description == null && cols.material != null) { cols.description = cols.material; delete cols.material; }
  return cols;
}

// ---------- values ----------
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n) => String(n).padStart(2, '0');
const year = (y) => (String(y).length === 2 ? 2000 + Number(y) : Number(y));
const iso = (y, m, d) => {
  const s = `${year(y)}-${pad(m)}-${pad(d)}`;
  return isISO(s) ? s : null;
};
const NUMERIC_DATE = /^(\d{1,4})([./-])(\d{1,2})\2(\d{2,4})(?:[ T].*)?$/;

/** 'DMY' | 'MDY' from the values of one date column, or null when every value is ambiguous (e.g. 04/01/2027). */
export function detectDateOrder(values) {
  let dmy = false;
  let mdy = false;
  let dots = false;
  for (const v of values) {
    const m = NUMERIC_DATE.exec(String(v || '').trim());
    if (!m || m[1].length === 4) continue;
    if (m[2] === '.') dots = true;
    if (Number(m[1]) > 12) dmy = true;
    if (Number(m[3]) > 12) mdy = true;
  }
  if (dmy && !mdy) return 'DMY';
  if (mdy && !dmy) return 'MDY';
  if (dots) return 'DMY';
  return null;
}

/** An ISO date from a report cell, or null. order: 'DMY' | 'MDY' for numeric dates like 04/01/2027. */
export function parseDate(v, order = 'DMY') {
  const s = String(v ?? '').trim();
  if (!s) return null;
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return iso(m[1], m[2], m[3]);
  m = NUMERIC_DATE.exec(s);
  if (m) {
    if (m[1].length === 4) return iso(m[1], m[3], m[4]);
    return order === 'MDY' ? iso(m[4], m[1], m[3]) : iso(m[4], m[3], m[1]);
  }
  m = /^(\d{1,2})[\s-]([a-z]{3,4})[a-z]*\.?[\s-,]+(\d{2,4})$/i.exec(s); // 4 Jan 2027, 04-Jan-27
  if (m && MONTHS[m[2].toLowerCase()]) return iso(m[3], MONTHS[m[2].toLowerCase()], m[1]);
  m = /^([a-z]{3,4})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{2,4})$/i.exec(s); // Jan 4, 2027
  if (m && MONTHS[m[1].toLowerCase()]) return iso(m[3], MONTHS[m[1].toLowerCase()], m[2]);
  if (/^\d{5}$/.test(s) && Number(s) > 30000 && Number(s) < 80000) return addDays('1899-12-30', Number(s)); // Excel serial
  return null;
}

/** A number from a report cell: 1,000 / 1.000 / 1.000,5 / 1,000.5 / 1000. european: decimal comma. */
export function parseNum(v, european = false) {
  let s = String(v ?? '').trim().replace(/\s/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = /^\d{1,3}(,\d{3})+$/.test(s) && !european ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s) && european) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const unit = (u) => (u ? UNITS[norm(u).replace(/\s/g, '')] || String(u).trim() : '');
const cleanPO = (v) => String(v ?? '').trim().replace(/\s+/g, '');

/**
 * Parses a report. Returns { columns, missing, dateOrder, dateOrderGuessed, pos, problems, rowCount }.
 * pos: [{ number, supplier, supplierEmail, contactName, orderDate, lines: [{ no, description, material, qty, open, uom, need, confirmed, neededFor }] }]
 * options.dateOrder forces 'DMY' or 'MDY' for ambiguous numeric dates.
 */
export function parseReport(text, options = {}) {
  const { rows } = splitRows(text);
  if (rows.length < 2) return { columns: {}, missing: REQUIRED, pos: [], problems: [{ row: null, text: 'Paste the report with its header row and at least one PO line.' }], rowCount: 0 };
  const [header, ...body] = rows;
  const columns = mapColumns(header);
  const missing = REQUIRED.filter((f) => columns[f] == null);
  if (missing.length) return { columns, missing, header, pos: [], problems: [], rowCount: body.length };

  const dateValues = ['need', 'confirmed', 'orderDate'].filter((f) => columns[f] != null).flatMap((f) => body.map((r) => r[columns[f]]));
  const detected = detectDateOrder(dateValues);
  const dateOrder = options.dateOrder || detected || 'MDY';
  const european = dateOrder === 'DMY' && dateValues.some((v) => /^\d{1,2}\.\d{1,2}\./.test(String(v || '')));
  const get = (r, f) => (columns[f] == null ? '' : r[columns[f]] ?? '');

  const byPO = new Map();
  const problems = [];
  body.forEach((r, i) => {
    const rowNo = i + 2;
    const number = cleanPO(get(r, 'po'));
    const supplier = get(r, 'supplier').trim();
    const description = get(r, 'description').trim();
    const qty = parseNum(get(r, 'qty'), european);
    const need = parseDate(get(r, 'need'), dateOrder);
    const why = [!number && 'no PO number', !supplier && 'no supplier', !description && 'no description', !(qty > 0) && 'no quantity', !need && `delivery date "${get(r, 'need')}" not understood`].filter(Boolean);
    if (why.length) { problems.push({ row: rowNo, text: `Row ${rowNo}: ${why.join(', ')}` }); return; }
    const open = columns.open != null ? parseNum(get(r, 'open'), european) : null;
    if (open === 0) return; // fully delivered lines are not open
    let po = byPO.get(number);
    if (!po) {
      po = { number, supplier, supplierEmail: get(r, 'supplierEmail').trim() || null, contactName: get(r, 'contactName').trim() || null, orderDate: parseDate(get(r, 'orderDate'), dateOrder), lines: [] };
      byPO.set(number, po);
    } else if (norm(po.supplier) !== norm(supplier)) {
      problems.push({ row: rowNo, text: `Row ${rowNo}: PO ${number} has two suppliers (${po.supplier}, ${supplier})` });
      return;
    }
    const lineNo = parseNum(get(r, 'line')) || (po.lines.length + 1) * 10;
    if (po.lines.some((l) => l.no === lineNo)) { problems.push({ row: rowNo, text: `Row ${rowNo}: PO ${number} line ${lineNo} appears twice` }); return; }
    po.lines.push({
      no: lineNo, description, material: get(r, 'material').trim() || null, qty, open: open != null && open < qty ? open : null,
      uom: unit(get(r, 'uom')), need, confirmed: parseDate(get(r, 'confirmed'), dateOrder), neededFor: get(r, 'neededFor').trim() || null,
    });
  });
  return { columns, missing: [], dateOrder, dateOrderGuessed: !detected && !options.dateOrder, pos: [...byPO.values()], problems, rowCount: body.length };
}

// ---------- report vs what Arrivals tracks ----------
const COMPANY = /\b(inc|co|corp|corporation|company|ltd|limited|llc|gmbh|ag|bv|nv|sa|sas|srl|spa|plc|pty|kg)\b/g;
export const supplierKeyOf = (name) => norm(name).replace(/^\d{3,} /, '').replace(COMPANY, '').replace(/\s+/g, ' ').trim();

/**
 * Compares a parsed report with tracked POs.
 * tracked: [{ key, number, supplierKey, done, lines: [{ no, qty, received, need, description, done }] }]
 * suppliers: [{ key, name, aliases? }]
 * Returns { newPOs, newSuppliers, changes, missing, unknownSuppliers }.
 */
export function diffReport(report, tracked, suppliers) {
  const byNumber = new Map(tracked.map((t) => [String(t.number), t]));
  const supplierBy = new Map();
  for (const s of suppliers) for (const n of [s.name, ...(s.aliases || [])]) supplierBy.set(supplierKeyOf(n), s);
  const newPOs = [];
  const changes = [];
  const newSuppliers = new Map();
  const unknownSuppliers = new Map();
  for (const po of report.pos) {
    const t = byNumber.get(po.number);
    if (!t) {
      const known = supplierBy.get(supplierKeyOf(po.supplier));
      if (known) newPOs.push({ ...po, supplierKey: known.key, supplierName: known.name });
      else if (po.supplierEmail) {
        const k = supplierKeyOf(po.supplier).replace(/\s+/g, '-') || `supplier-${newSuppliers.size + 1}`;
        if (!newSuppliers.has(k)) newSuppliers.set(k, { key: k, name: po.supplier, email: po.supplierEmail, contactName: po.contactName || po.supplier });
        newPOs.push({ ...po, supplierKey: k, supplierName: po.supplier, newSupplier: true });
      } else {
        const u = unknownSuppliers.get(po.supplier) || { name: po.supplier, pos: [] };
        u.pos.push(po.number);
        unknownSuppliers.set(po.supplier, u);
      }
      continue;
    }
    const lines = new Map((t.lines || []).map((l) => [Number(l.no), l]));
    for (const l of po.lines) {
      const cur = lines.get(Number(l.no));
      if (!cur) { changes.push({ key: t.key, number: po.number, no: l.no, field: 'newLine', line: l, text: `Line ${l.no} added: ${l.qty} ${l.uom} ${l.description}`.replace(/\s+/g, ' ') }); continue; }
      if (cur.done) continue;
      if (l.need && l.need !== cur.need) changes.push({ key: t.key, number: po.number, no: l.no, field: 'need', from: cur.need, to: l.need });
      if (l.qty !== cur.qty) changes.push({ key: t.key, number: po.number, no: l.no, field: 'qty', from: cur.qty, to: l.qty, uom: cur.uom || l.uom || '' });
      if (l.open != null) {
        const deliveredPerReport = l.qty - l.open;
        const received = cur.received || 0;
        if (deliveredPerReport > received) changes.push({ key: t.key, number: po.number, no: l.no, field: 'received', from: received, to: deliveredPerReport, uom: cur.uom || l.uom || '' });
      }
    }
  }
  const inReport = new Set(report.pos.map((p) => p.number));
  const missing = tracked.filter((t) => !t.done && !inReport.has(String(t.number))).map((t) => ({ key: t.key, number: t.number, supplierName: t.supplierName }));
  return { newPOs, newSuppliers: [...newSuppliers.values()], changes, missing, unknownSuppliers: [...unknownSuppliers.values()] };
}
