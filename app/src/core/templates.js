// Every word Arrivals sends to a supplier comes from these fixed templates, filled by code.
// No model-written text ever goes to a supplier.
import { fmt } from './dates.js';
import { describePart, openQty } from './plan.js';

const t = (text, marks) => ({ type: 'text', text, ...(marks ? { marks } : {}) });
const em = (text) => t(text, [{ type: 'em' }]);
const strong = (text) => t(text, [{ type: 'strong' }]);
const p = (...content) => ({ type: 'paragraph', content: content.filter(Boolean) });
const ul = (items) => ({ type: 'bulletList', content: items.map((c) => ({ type: 'listItem', content: [p(...c)] })) });
export const doc = (...content) => ({ type: 'doc', version: 1, content: content.filter(Boolean) });
export const plainDoc = (text) => doc(...String(text).split(/\n{2,}/).map((para) => p(t(para))));

const n = (x) => Number(x).toLocaleString('en-US');
const first = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const item = (l) => `${n(openQty(l))} ${l.uom ? `${l.uom} ` : ''}${l.description || l.material || ''}`.trim();
const lineLabel = (po, l) => ((po.lines || []).length > 1 ? `Line ${l.no}: ` : '');

const footer = (buyerName) => p(em(`Sent by Arrivals for ${buyerName}. Just reply to this email; ${first(buyerName)} sees every reply.`));
const greet = (contactName) => p(t(contactName ? `Hi ${first(contactName)},` : 'Hello,'));
const br = { type: 'hardBreak' };
const signoff = (buyerName) => p(t('Thanks,'), br, t(first(buyerName)));

const pick = (po, nos) => (po.lines || []).filter((l) => !nos || nos.map(String).includes(String(l.no)));

/** ctx: { po, lines?: [no], contactName, buyerName, today } */
export function ask({ po, lines, contactName, buyerName, today }) {
  return doc(
    greet(contactName),
    p(t(`Could you confirm when these will be with us? PO ${po.number}:`)),
    ul(pick(po, lines).map((l) => [t(`${lineLabel(po, l)}${item(l)}, needed at our dock by `), strong(fmt(l.need, today))])),
    p(t('A one-line reply is fine, for example "ships Fri 8 Jan". If only part can make it, tell us how much and when.')),
    signoff(buyerName),
    footer(buyerName),
  );
}

export function nudge({ po, lines, contactName, buyerName, today, count = 1 }) {
  return doc(
    greet(contactName),
    p(t(`${count > 1 ? 'Another quick reminder' : 'A quick reminder'} about PO ${po.number}. Could you confirm dates for:`)),
    ul(pick(po, lines).map((l) => [t(`${lineLabel(po, l)}${item(l)}, needed by ${fmt(l.need, today)}`)])),
    p(t('A one-line reply is enough.')),
    signoff(buyerName),
    footer(buyerName),
  );
}

export function followUp({ po, lines, contactName, buyerName, today }) {
  const ls = pick(po, lines);
  return doc(
    p(t(`Thanks${contactName ? ` ${first(contactName)}` : ''}. Do you have a date we can plan with for:`)),
    ul(ls.map((l) => {
      const undated = (l.parts || []).filter((x) => x.kind === 'none').reduce((a, x) => a + (x.qty || 0), 0);
      const qty = undated && undated < openQty(l) ? `the remaining ${n(undated)} ${l.uom || ''} of ` : '';
      return [t(`${lineLabel(po, l)}${qty}${l.description || l.material}, needed by ${fmt(l.need, today)}`.replace(/\s+/g, ' '))];
    })),
    p(t('Even a rough week helps us plan.')),
    signoff(buyerName),
    footer(buyerName),
  );
}

export function recheck({ po, lines, contactName, buyerName, today }) {
  const ls = pick(po, lines);
  return doc(
    greet(contactName),
    p(t(`Checking PO ${po.number} is still on track:`)),
    ul(ls.map((l) => [t(`${lineLabel(po, l)}${item(l)}: ${(l.plan || []).map((x) => describePart(x, today)).join('; ') || 'as confirmed'}`)])),
    p(t("If anything has changed, just reply. If not, there's no need to answer.")),
    signoff(buyerName),
    footer(buyerName),
  );
}

export function askShipped({ po, lines, contactName, buyerName, today }) {
  const ls = pick(po, lines);
  return doc(
    greet(contactName),
    p(t(`PO ${po.number}: ${ls.map((l) => `${lineLabel(po, l)}${item(l)}`).join('; ')} was due at our dock ${fmt(ls[0]?.parts?.find((x) => x.overdue)?.dock || ls[0]?.need, today)} and hasn't arrived yet.`)),
    p(t('Has it shipped? A tracking number would help.')),
    signoff(buyerName),
    footer(buyerName),
  );
}

/** Read-back after a reply: what Arrivals recorded, so a wrong reading gets corrected by the supplier. */
export function readBack({ po, changes, contactName, buyerName }) {
  return doc(
    p(t(`Thanks${contactName ? ` ${first(contactName)}` : ''}, noted for PO ${po.number}:`)),
    ul(changes.map((c) => {
      const l = (po.lines || []).find((x) => String(x.no) === String(c.no)) || {};
      return [t(`${lineLabel(po, l)}${l.description || l.material || ''}: ${c.text}`)];
    })),
    p(t("Reply if that's not right.")),
    p(t(first(buyerName))),
    footer(buyerName),
  );
}

/** Internal note on hand-off (not visible to the supplier). */
export function handOffNote({ reason, quote, supplierName }) {
  return doc(
    p(strong('Needs you: '), t(reason)),
    quote ? p(t(`${supplierName || 'Supplier'} wrote: `), em(`"${quote}"`)) : null,
    p(t('In the Delivery panel: Ask to expedite, Accept the new date, or I\'ll handle it.')),
  );
}

/** Internal note recording a reply received outside the thread (phone, text, direct email). */
export function elsewhereNote({ text, how, contactName, addedBy }) {
  return doc(
    p(strong(`Reply from ${contactName || 'the supplier'} by ${how}`), t(` (added by ${addedBy || 'the buyer'}):`)),
    ...String(text).split(/\n{2,}/).map((para) => p(em(para))),
  );
}

/** Internal note: something Arrivals did that the team should see. */
export function agentNote(text) {
  return doc(p(t(text)));
}

/** Draft for the buyer to edit and send (Ask to expedite). Plain text, so the buyer can change anything. */
export function expediteDraft({ po, line, contactName, buyerName, today }) {
  const exp = line.expected?.date;
  return [
    contactName ? `Hi ${first(contactName)},` : 'Hello,',
    '',
    `We need ${item(line)} at our dock by ${fmt(line.need, today)}${line.neededFor ? ` for ${line.neededFor}` : ''}. `
      + `${exp ? `Your current date gets it here ${fmt(exp, today)}, which is too late for us. ` : ''}`
      + 'Could you ship part of it earlier, or expedite?',
    '',
    'Thanks,',
    first(buyerName),
  ].join('\n');
}
