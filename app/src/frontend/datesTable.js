// The open lines as tab-separated text, to paste into a spreadsheet or the ERP's upload sheet.
const HEAD = ['PO', 'Line', 'Supplier', 'Material', 'Quantity', 'Needed', 'Promised', 'Expected', 'Supplier said'];

/** One cell: no tabs or line breaks, and never read as a formula (the words can come from a supplier's email). */
const cell = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().replace(/^(?=[=+\-@])/, "'");

/** Dates are YYYY-MM-DD so a spreadsheet reads them the same way everywhere. */
export function datesTable(rows) {
  const open = (rows || []).filter((r) => r.riskKey !== 'done')
    .sort((a, b) => String(a.po).localeCompare(String(b.po)) || Number(a.line) - Number(b.line));
  const lines = open.map((r) => [r.po, r.line, r.supplier, r.material, r.qty, r.needIso, r.promised, r.expectedIso, r.said].map(cell).join('\t'));
  return { count: open.length, text: [HEAD.join('\t'), ...lines].join('\n') };
}
