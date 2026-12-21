import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDateOrder, diffReport, mapColumns, parseDate, parseNum, parseReport, splitRows, supplierKeyOf } from '../src/core/report.js';

const SAP_TSV = [
  'Purchasing Document\tItem\tVendor/supplying plant\tName of Vendor\tMaterial\tShort Text\tOrder Quantity\tOrder Unit\tDelivery date\tStill to be delivered (qty)\tDocument Date',
  '4500018342\t00010\t100171\tHollis Can Co.\t300-1120\t5 L open-top tin, lacquered\t4.000\tST\t04.01.2027\t4.000\t27.11.2026',
  '4500018342\t00020\t100171\tHollis Can Co.\t300-1121\t5 L lid for open-top tin\t4.000\tST\t04.01.2027\t1.500\t27.11.2026',
  '4500018500\t00010\t100171\tHollis Can Co.\t300-1120\t5 L open-top tin, lacquered\t2.400\tST\t18.01.2027\t2.400\t18.12.2026',
  '4500018501\t00010\t100999\tKestrel Drum Works\t300-2200\t200 L steel drum\t40\tST\t20.01.2027\t40\t18.12.2026',
  '4500018399\t00010\t100171\tHollis Can Co.\t300-1120\t5 L open-top tin, lacquered\t1.000\tST\t22.12.2026\t0\t01.12.2026',
].join('\n');

test('report: SAP ME2N paste (tabs, German number and date format, item 00010)', () => {
  const r = parseReport(SAP_TSV);
  assert.deepEqual(r.missing, []);
  assert.equal(r.dateOrder, 'DMY');
  assert.equal(r.pos.length, 3, 'the fully delivered PO (open 0) is not open');
  const hero = r.pos.find((p) => p.number === '4500018342');
  assert.equal(hero.supplier, 'Hollis Can Co.');
  assert.equal(hero.orderDate, '2026-11-27');
  assert.deepEqual(hero.lines.map((l) => [l.no, l.qty, l.open, l.uom, l.need, l.material]), [
    [10, 4000, null, 'pcs', '2027-01-04', '300-1120'],
    [20, 4000, 1500, 'pcs', '2027-01-04', '300-1121'],
  ]);
});

test('report: quoted CSV with US dates and a comma in the supplier name', () => {
  const csv = 'PO Number,Line,Supplier,Supplier email,Description,Qty,UoM,Need date\n'
    + '"7781",1,"Hollis Can Co., Inc.",orders@hollis.example.com,"Lid, 5 L",1500,EA,01/13/2027\n'
    + '7781,2,"Hollis Can Co., Inc.",orders@hollis.example.com,"Tin ""lacquered""",1500,EA,1/20/27\n';
  const r = parseReport(csv);
  assert.equal(r.dateOrder, 'MDY');
  assert.equal(r.dateOrderGuessed, false);
  assert.deepEqual(r.pos[0].lines.map((l) => [l.no, l.description, l.need, l.uom]), [[1, 'Lid, 5 L', '2027-01-13', 'pcs'], [2, 'Tin "lacquered"', '2027-01-20', 'pcs']]);
  assert.equal(r.pos[0].supplierEmail, 'orders@hollis.example.com');
});

test('report: ambiguous dates are flagged, and the buyer can say which order they are in', () => {
  const csv = 'PO,Supplier,Description,Qty,Delivery date\n9001,Hollis Can Co.,Tin,10,04/01/2027\n';
  const guess = parseReport(csv);
  assert.equal(guess.dateOrderGuessed, true);
  assert.equal(guess.pos[0].lines[0].need, '2027-04-01');
  assert.equal(parseReport(csv, { dateOrder: 'DMY' }).pos[0].lines[0].need, '2027-01-04');
});

test('report: missing required columns are named; bad rows are reported, not guessed', () => {
  const r = parseReport('PO,Vendor,Qty\n1,A,2\n');
  assert.deepEqual(r.missing.sort(), ['description', 'need']);
  const bad = parseReport('PO,Vendor,Description,Qty,Delivery date\n1,A,Tin,2,soon\n2,A,Tin,,2027-01-04\n3,A,Tin,5,2027-01-04\n');
  assert.equal(bad.pos.length, 1);
  assert.equal(bad.problems.length, 2);
  assert.match(bad.problems[0].text, /Row 2: delivery date "soon" not understood/);
  assert.match(bad.problems[1].text, /Row 3: no quantity/);
});

test('report: values', () => {
  assert.equal(parseNum('1,000'), 1000);
  assert.equal(parseNum('1.000', true), 1000);
  assert.equal(parseNum('1.000,5'), 1000.5);
  assert.equal(parseNum('2.5'), 2.5);
  assert.equal(parseDate('2027-01-04 00:00:00'), '2027-01-04');
  assert.equal(parseDate('4 Jan 2027'), '2027-01-04');
  assert.equal(parseDate('04-Jan-27'), '2027-01-04');
  assert.equal(parseDate('Jan 4, 2027'), '2027-01-04');
  assert.equal(parseDate('46391'), '2027-01-04', 'Excel serial day');
  assert.equal(parseDate('31.02.2027'), null);
  assert.equal(detectDateOrder(['13/01/2027']), 'DMY');
  assert.equal(detectDateOrder(['01/13/2027']), 'MDY');
  assert.equal(detectDateOrder(['01/02/2027']), null);
  assert.equal(supplierKeyOf('Hollis Can Co., Inc.'), supplierKeyOf('HOLLIS CAN CO'));
  assert.equal(supplierKeyOf('100171 Hollis Can Co.'), 'hollis can');
  assert.equal(splitRows('a;b\n1;2').delim, ';');
  assert.equal(mapColumns(['Material', 'PO', 'Qty']).description, 0, 'a lone Material column is the description');
});

test('report vs tracked: new POs, new and unknown suppliers, changed lines, deliveries, POs not in the report', () => {
  const r = parseReport(SAP_TSV);
  const tracked = [
    { key: 'SDL-15', number: '4500018342', supplierKey: 'hollis', supplierName: 'Hollis Can Co.', lines: [{ no: 10, qty: 4000, received: 0, need: '2027-01-05' }, { no: 20, qty: 4000, received: 0, need: '2027-01-04' }] },
    { key: 'SDL-16', number: '4500018377', supplierKey: 'hollis', supplierName: 'Hollis Can Co.', lines: [{ no: 10, qty: 500, received: 0, need: '2027-01-11' }] },
    { key: 'SDL-17', number: '4500018415', supplierKey: 'hollis', supplierName: 'Hollis Can Co.', done: true, lines: [] },
  ];
  const d = diffReport(r, tracked, [{ key: 'hollis', name: 'Hollis Can Co' }]);
  assert.deepEqual(d.newPOs.map((p) => [p.number, p.supplierKey]), [['4500018500', 'hollis']]);
  assert.deepEqual(d.unknownSuppliers, [{ name: 'Kestrel Drum Works', pos: ['4500018501'] }]);
  assert.deepEqual(d.changes.map((c) => [c.key, c.no, c.field, c.from, c.to]), [['SDL-15', 10, 'need', '2027-01-05', '2027-01-04'], ['SDL-15', 20, 'received', 0, 2500]]);
  assert.deepEqual(d.missing.map((m) => m.key), ['SDL-16'], 'received POs are not reported missing');

  const withEmail = parseReport(SAP_TSV.replace('Document Date', 'Document Date\tSupplier email').split('\n').map((l, i) => (i ? `${l}\torders@kestrel.example.com` : l)).join('\n'));
  const d2 = diffReport(withEmail, tracked, [{ key: 'hollis', name: 'Hollis Can Co' }]);
  assert.deepEqual(d2.newSuppliers.map((s) => [s.key, s.name, s.email]), [['kestrel-drum-works', 'Kestrel Drum Works', 'orders@kestrel.example.com']]);
  assert.equal(d2.newPOs.find((p) => p.number === '4500018501').newSupplier, true);
});
