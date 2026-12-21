// Sample data for the one-click sample project: a paint plant and six suppliers.
// Supplier names, contacts, PO lines and past promises are invented (labelled "Sample data").
// Each supplier's order→receipt history is REAL: the BPI Challenge 2019 vendor in the same material
// category (sample-history.json), shifted by whole weeks so weekdays stay true.
import history from './sample-history.json';
import { addDays, addWorkdays, diffDays } from './core/dates.js';

const ord = (n) => `${n}${[, 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th'}`;

export const SAMPLE_SUPPLIERS = [
  { key: 'hollis', name: 'Hollis Can Co.', contact: 'Tom Reyes', slug: 'hollis', transitDays: 2, locale: 'en-GB', what: 'Metal tins and lids',
    slips: [3, 0, 4, 2, 5, 3, 0, 6, 0] },
  { key: 'northgate', name: 'Northgate Labels', contact: 'Priya Shah', slug: 'northgate', transitDays: 1, locale: 'en-GB', what: 'Labels',
    slips: [0, 0, -1, 0, 1, 0, 0, 0, -1, 0, 0, 0] },
  { key: 'pacific', name: 'Pacific Pail', contact: 'Sam Ortiz', slug: 'pacific', transitDays: 2, locale: 'en-US', what: 'Plastic pails',
    slips: [0, 1, 2, 0, 1, 0, 0] },
  { key: 'brenner', name: 'Brenner Minerals', contact: 'Petra Lang', slug: 'brenner', transitDays: 3, locale: 'de-DE', what: 'Extenders and talc',
    slips: [0, 2, 0, 0, 3, 0, 0, 0] },
  { key: 'valmont', name: 'Valmont Polymers', contact: 'Tim Becker', slug: 'valmont', transitDays: 2, locale: 'en-GB', what: 'Binders',
    slips: [2, 0, 3, 1, 0, 2, 0, 4, 0, 2] },
  { key: 'iris', name: 'Iris Colour', contact: 'Pilar Ruiz', slug: 'iris', transitDays: 3, locale: 'es-ES', what: 'Colorants and TiO2',
    slips: [4, 0, 5, 3, 0, 6] },
];

/** Real BPI receipt history for a sample supplier, shifted so the latest receipt is 7–13 days before today. */
export function realHistory(key, today) {
  const h = history.suppliers[key];
  const latest = h.pairs.reduce((m, [, r]) => (r > m ? r : m), '0000');
  const weeks = Math.floor(diffDays(latest, addDays(today, -7)) / 7);
  const shift = weeks * 7;
  return {
    bpiVendor: h.bpiVendor,
    category: h.category,
    leads: h.pairs.map(([o, r]) => ({ order: addDays(o, shift), receipt: addDays(r, shift), source: 'bpi2019' })),
  };
}

/** Sample promise→receipt pairs: a supplier's record of keeping (or missing) promised dock dates. */
export function sampleSlips(sup, today) {
  return sup.slips.map((late, i) => {
    const promised = addWorkdays(today, -(5 + i * 6));
    return { promised, received: addDays(promised, late), source: 'sample' };
  });
}

/**
 * The 14 sample POs, relative to today (D). wd(n) = n working days from today.
 * state: how far Arrivals already got with each (so the queue tells a story on day one).
 */
export function samplePOs(today, holidays = []) {
  const wd = (n) => addWorkdays(today, n, holidays);
  const ago = (n) => addDays(today, -n);
  return [
    {
      number: '4500018342', supplierKey: 'hollis', orderDate: ago(24), hero: true,
      lines: [
        { no: '10', material: 'TIN-5L-OT', description: '5 L open-top tin, lacquered', qty: 4000, uom: 'pcs', need: wd(8), neededFor: 'Filling run FR-2201 (Interior Matt White)' },
        { no: '20', material: 'LID-5L', description: '5 L lid for open-top tin', qty: 4000, uom: 'pcs', need: wd(8), neededFor: 'Filling run FR-2201 (Interior Matt White)' },
      ],
      state: { asked: wd(-1) },
    },
    {
      number: '4500018377', supplierKey: 'hollis', orderDate: ago(30),
      lines: [{ no: '10', material: 'TIN-1L', description: '1 L tin', qty: 8000, uom: 'pcs', need: wd(12), neededFor: 'Filling run FR-2207 (Trim Gloss)' }],
      state: { asked: wd(-6), reply: wd(-5), plan: { '10': [{ kind: 'ship', date: wd(5), quote: `8000 x 1L will ship on the ${ord(+wd(5).slice(8, 10))}` }] } },
    },
    {
      number: '4500018415', supplierKey: 'hollis', orderDate: ago(40),
      lines: [{ no: '10', material: 'LID-5L', description: '5 L lid for open-top tin', qty: 6000, uom: 'pcs', need: wd(-3), received: 6000 }],
      state: { asked: wd(-12), reply: wd(-11), received: wd(-4) },
    },
    {
      number: '4500018350', supplierKey: 'northgate', orderDate: ago(9),
      lines: [{ no: '10', material: 'LBL-IMW-5L', description: 'Front label, Interior Matt White 5 L (rolls of 2,000)', qty: 4, uom: 'rolls', need: wd(6), neededFor: 'Filling run FR-2201' }],
      state: { asked: wd(-4), reply: wd(-4), plan: { '10': [{ kind: 'dock', date: wd(2), quote: 'Booked to arrive with you' }] } },
    },
    {
      number: '4500018391', supplierKey: 'northgate', orderDate: ago(1),
      lines: [{ no: '10', material: 'LBL-TG-1L', description: 'Front label, Trim Gloss 1 L (rolls of 2,000)', qty: 4, uom: 'rolls', need: wd(11), neededFor: 'Filling run FR-2207' }],
      state: {},
    },
    {
      number: '4500018366', supplierKey: 'pacific', orderDate: ago(21),
      lines: [{ no: '10', material: 'PAIL-20L', description: '20 L plastic pail with lid', qty: 960, uom: 'pcs', need: wd(3), neededFor: 'Filling run FR-2199 (Masonry Paint)' }],
      state: { asked: wd(-2), reply: wd(-2), plan: { '10': [{ kind: 'shipped', date: wd(-1), tracking: 'PP-1Z-0049-2271', quote: 'shipped yesterday, tracking PP-1Z-0049-2271' }] } },
    },
    {
      number: '4500018402', supplierKey: 'pacific', orderDate: ago(16),
      lines: [{ no: '10', material: 'PAIL-10L', description: '10 L plastic pail with lid', qty: 1440, uom: 'pcs', need: wd(7), neededFor: 'Filling run FR-2205' }],
      state: { asked: wd(-5), nudges: 2, handed: 'No reply from Pacific Pail in 5 working days (2 reminders sent)' },
    },
    {
      number: '4500018359', supplierKey: 'brenner', orderDate: ago(12),
      lines: [{ no: '10', material: 'CACO3-5', description: 'Calcium carbonate extender, 1 t big bags', qty: 22, uom: 't', need: wd(9), neededFor: 'Batch plan week 3' }],
      state: { asked: wd(-3), reply: wd(-2), plan: { '10': [{ kind: 'dock', window: { from: wd(5), to: wd(9) }, quote: 'Lieferung in der kommenden Woche' }] } },
    },
    {
      number: '4500018384', supplierKey: 'brenner', orderDate: ago(10),
      lines: [{ no: '10', material: 'TALC-10', description: 'Talc, 1 t big bags', qty: 6, uom: 't', need: wd(10), neededFor: 'Batch plan week 3' }],
      state: { asked: wd(-3), reply: wd(-2), followUps: 1, lastAsked: wd(-1), plan: { '10': [{ kind: 'none', quote: 'Den Liefertermin melden wir, sobald die Spedition bestätigt' }] } },
    },
    {
      number: '4500018345', supplierKey: 'valmont', orderDate: ago(18),
      lines: [{ no: '10', material: 'SA-BINDER-50', description: 'Styrene-acrylic binder, 1,000 kg IBCs', qty: 10000, uom: 'kg', need: wd(4), neededFor: 'Batches B-4471 to B-4474' }],
      state: {
        asked: wd(-4), reply: wd(-3),
        plan: { '10': [{ kind: 'dock', qty: 6000, date: wd(1), quote: 'Six IBCs on site' }, { kind: 'dock', qty: 4000, date: wd(6), quote: 'the balance the week after' }] },
        handed: 'Line 10 is expected after the need date: the last 4,000 kg arrives after the batches start', late: true,
      },
    },
    {
      number: '4500018398', supplierKey: 'valmont', orderDate: ago(6),
      lines: [{ no: '10', material: 'SA-BINDER-50', description: 'Styrene-acrylic binder, 1,000 kg IBCs', qty: 12000, uom: 'kg', need: wd(14), neededFor: 'Batches B-4480 to B-4485' }],
      state: { asked: wd(-2), reply: wd(-1), plan: { '10': [{ kind: 'ship', date: wd(7), quote: 'Dispatch planned' }] } },
    },
    {
      number: '4500018371', supplierKey: 'iris', orderDate: ago(26),
      lines: [
        { no: '10', material: 'CLR-BLUE-25', description: 'Blue colorant paste, 25 kg drums', qty: 200, uom: 'kg', need: wd(6), neededFor: 'Tinting stock' },
        { no: '20', material: 'CLR-RED-25', description: 'Red colorant paste, 25 kg drums', qty: 125, uom: 'kg', need: wd(6), neededFor: 'Tinting stock' },
        { no: '30', material: 'TIO2-25', description: 'Titanium dioxide, 25 kg bags', qty: 1500, uom: 'kg', need: wd(8), neededFor: 'Batch B-4476' },
      ],
      state: {
        asked: wd(-3), reply: wd(-2), followUps: 1, lastAsked: wd(-1),
        plan: { '10': [{ kind: 'dock', date: wd(5), quote: 'el azul llega' }], '20': [{ kind: 'none', quote: 'el rojo todavía sin fecha' }], '30': [{ kind: 'ready', date: wd(2), quote: 'el dióxido de titanio estará listo para recoger' }] },
      },
    },
    {
      number: '4500018388', supplierKey: 'iris', orderDate: ago(11),
      lines: [{ no: '10', material: 'CLR-YEL-IBC', description: 'Yellow oxide colorant paste, 1,000 kg IBC', qty: 1000, uom: 'kg', need: wd(9), neededFor: 'Tinting stock' }],
      state: { asked: wd(-2), reply: wd(-1), plan: { '10': [{ kind: 'ship', date: wd(4), quote: 'Podemos enviar' }] }, handed: 'Iris Colour asks whether 200 kg drums are acceptable instead of the IBC' },
    },
    {
      number: '4500018410', supplierKey: 'iris', orderDate: ago(2),
      lines: [{ no: '10', material: 'TIO2-25', description: 'Titanium dioxide, 25 kg bags', qty: 2000, uom: 'kg', need: wd(15), neededFor: 'Batch B-4490' }],
      state: {},
    },
  ];
}
