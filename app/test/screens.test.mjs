// What the pictures on the screens show: follow-up stage, timeline rows, weekly counts, the date scale, and who sees the tour.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const kv = new Map();
let broken = false;
mock.module('@forge/kvs', {
  exports: {
    kvs: { get: async (k) => { if (broken) throw new Error('down'); return kv.get(k); }, set: async (k, v) => { kv.set(k, v); } },
    WhereConditions: {},
  },
});
mock.module('../src/jira.js', { exports: { getProperty: async () => null, setProperty: async () => {} } });

const { datesTable } = await import('../src/frontend/datesTable.js');
const { byWeek, panelView, queueRows, stageOf } = await import('../src/view.js');
const { assessPO } = await import('../src/core/plan.js');
const { scale, ticks } = await import('../src/frame/scale.js');
const { markTourSeen, tourPending } = await import('../src/store.js');

const today = '2026-12-21';
const supplier = { key: 'hollis', name: 'Hollis Can Co.', transitDays: 2, reliable: false, lead: { n: 200, p20: 22, p50: 36, p80: 49 }, slip: { n: 9, late: 6, median: 3, p80: 4, keptRate: 0.33 } };
const po = (over = {}, plan = []) => assessPO({
  number: '1', supplierKey: 'hollis', supplierName: 'Hollis Can Co.', orderDate: '2026-11-27', agent: { mode: 'auto' }, log: [],
  lines: [{ no: '10', qty: 4000, uom: 'pcs', description: 'Tin', need: '2027-01-04', received: 0, plan }], ...over,
}, { today, supplier });
const promise = [{ kind: 'ship', date: '2026-12-31', qty: null, quote: 'ships Thursday' }];

test('stage: ask, reply, date, delivery follow the real state of the PO', () => {
  assert.equal(stageOf(po()), 0);
  assert.equal(stageOf(po({ agent: { mode: 'auto', lastAsked: '2026-12-18' } })), 1);
  assert.equal(stageOf(po({ agent: { mode: 'auto', lastAsked: '2026-12-18', lastReply: '2026-12-21' } })), 2);
  assert.equal(stageOf(po({}, promise)), 3);
  assert.equal(stageOf(po({ lines: [{ no: '10', qty: 5, received: 5, need: '2027-01-04', receipts: [{ date: today, qty: 5 }] }] })), 4);
});

test('timeline: a late line carries its need, promised and expected dates', () => {
  const v = panelView(po({}, promise), { settings: {}, supplier, today });
  const [r] = v.timeline.rows;
  assert.equal(r.need, '2027-01-04');
  assert.equal(r.promised, '2027-01-04');
  assert.ok(r.expected > r.need && r.risk === 'late');
  assert.match(r.status, /days? late/);
  assert.equal(v.supplier.promises.kept, 3);
});

test('timeline: nothing to draw once everything is received', () => {
  const v = panelView(po({ lines: [{ no: '10', qty: 5, received: 5, need: '2027-01-04', receipts: [{ date: today, qty: 5 }] }] }), { settings: {}, supplier, today });
  assert.equal(v.timeline, null);
});

test('activity: the old seeded suffix is not shown', () => {
  const v = panelView(po({ log: [{ id: 'a', day: today, by: 'Arrivals', kind: 'email', text: 'Asked Hollis Can Co. for dates (sample history)' }] }), { settings: {}, supplier, today });
  assert.equal(v.log[0].text, 'Asked Hollis Can Co. for dates');
});

test('list: tile counts, weeks and the table agree', () => {
  const issues = [{ key: 'A-1', properties: { arrivals: po({}, promise) } }, { key: 'A-2', properties: { arrivals: po() } }];
  const q = queueRows(issues, { suppliers: [], today });
  assert.equal(q.counts.late + q.counts.risk + q.counts.onTrack + q.counts.noDate, q.counts.open);
  assert.equal(q.weeks.reduce((n, w) => n + w.lines, 0), q.counts.open);
  assert.equal(q.timeline.rows[0].risk, 'late');
  assert.equal(q.timeline.rows[0].key, 'A-1');
});

test('copy dates: one row per open line, plain dates, nothing that runs as a formula', () => {
  const issues = [{ key: 'A-1', properties: { arrivals: po({}, promise) } }, { key: 'A-2', properties: { arrivals: po() } }];
  const q = queueRows(issues, { suppliers: [], today });
  const { count, text } = datesTable(q.rows);
  const rows = text.split('\n').map((l) => l.split('\t'));
  assert.equal(count, q.counts.open);
  assert.equal(rows.length, count + 1);
  assert.ok(rows.every((r) => r.length === rows[0].length));
  assert.match(rows[1][5], /^\d{4}-\d\d-\d\d$/);
  assert.ok(rows.some((r) => r[8] && r[8] !== 'Supplier said'), "the supplier's words are there");
  const bad = datesTable([{ po: '1', line: '10', riskKey: 'late', said: '=HYPERLINK("x")\tnext\nline' }]).text.split('\n');
  assert.equal(bad.length, 2);
  assert.equal(bad[1].split('\t')[8], `'=HYPERLINK("x") next line`);
  assert.equal(datesTable([{ po: '1', line: '10', riskKey: 'done' }]).count, 0);
});

test('weeks: overdue lines count in the current week', () => {
  const w = byWeek([{ needIso: '2026-12-01', riskKey: 'late' }, { needIso: '2026-12-23', riskKey: 'onTrack' }], today);
  assert.deepEqual(w, [{ week: '21 Dec', status: 'Late', lines: 1 }, { week: '21 Dec', status: 'On track', lines: 1 }]);
});

test('date scale: ordered, inside the width, labels never touch', () => {
  const data = { today, rows: [{ need: '2027-01-04', promised: null, expected: '2027-01-08', high: '2027-02-12' }] };
  for (const width of [280, 350, 800]) {
    const s = scale(data, width);
    assert.ok(s.x(today) < s.x('2027-01-04') && s.x('2027-01-04') < s.x('2027-01-08') && s.x('2027-02-12') <= width);
    const t = ticks(s, today, width);
    assert.equal(t[0].label, 'Today');
    for (let i = 1; i < t.length; i += 1) assert.ok(t[i].x - t[i - 1].x >= 50, `${width}: ${t[i].label}`);
  }
});

test('tour: once per person and screen; storage trouble never opens it', async () => {
  assert.equal(await tourPending('u1', 'list'), true);
  await markTourSeen('u1', 'list');
  assert.equal(await tourPending('u1', 'list'), false);
  assert.equal(await tourPending('u1', 'panel'), true);
  assert.equal(await tourPending('u2', 'list'), true);
  assert.equal(await tourPending(null, 'list'), false);
  assert.equal(await markTourSeen('u1', 'other'), false);
  broken = true;
  assert.equal(await tourPending('u2', 'list'), false);
  broken = false;
});

test('needs you: the supplier\'s words explain a late line, never a question about something else', () => {
  const settings = { policy: {} };
  const late = panelView(po({ agent: { mode: 'auto', needsYou: true, reason: 'Line 10 is late' } }, promise), { settings, supplier, today });
  assert.equal(late.handler.quote.text, 'ships Thursday');
  assert.equal(late.handler.next, null);
  const asked = po({ agent: { mode: 'auto', needsYou: true, reason: 'Hollis asks about drums' } }, [{ kind: 'dock', date: '2026-12-22', qty: null, quote: 'on Tuesday' }]);
  const question = panelView(asked, { settings, supplier, today });
  assert.notEqual(question.lines[0].risk.type, 'removed');
  assert.equal(question.handler.quote, null);
});
