// Reading a supplier reply: the prompt, the tool schema, and the code checks that decide what is trusted.
// The model only proposes statements. Code keeps a statement only if its quote is verbatim in the email,
// its date agrees with the supplier's own words, its line exists and its quantity fits. Anything else
// goes to the buyer instead of being guessed.
import { addDays, fmt, isISO, mondayOf, weekday, weekdayName } from './dates.js';
import { openQty } from './plan.js';

export const TOOL_NAME = 'record_reply';

export const SYSTEM = `You read one reply from a supplier about a purchase order (PO) and record what it says about delivery by calling ${TOOL_NAME}. You never guess.

What to record
- Only what the supplier states in their newest message. Ignore older quoted or forwarded messages, signatures, legal footers and auto-text, unless the newest text says an older date still stands.
- One statement per delivery: which line(s), the quantity, the kind of date, and the date or window.
- quote: the supplier's exact words for the statement, copied character for character (a short span, e.g. "we can ship 2000 tins fri").
- date_words: the exact words that give the date ("fri", "the 12th", "week of 18 Jan", "KW 3", "as requested"), or "" if there is no date.

kind
- ship: the date it leaves the supplier (ship, dispatch, ex works, goes out, leaves us).
- dock: the date it arrives at our site (delivered, with you, arrives, on site, ETA, as requested). If they give both a ship date and an arrival date for the same goods, record one dock statement.
- ready: ready for collection by our carrier.
- shipped: it has already left (date = the ship date if given; tracking = the tracking or AWB number exactly as written).
- none: no date for this line (waiting on material, will advise, can't commit yet).

Dates
- A bare weekday ("fri") is the first such day after today: one that names today's weekday means next week's ("today" means today). "next Friday" is the first Friday after today. "the 12th" is the next 12th on or after today. Numeric dates follow the supplier's locale.
- Use window_from/window_to for ranges, always working days: "week of 18 Jan" = that Monday to Friday; "KW 3" or "week 3" = ISO week 3, Monday to Friday; "early Feb" = 1–10 Feb; "mid Feb" = 11–20 Feb; "end of month" or "late Feb" = the last 5 working days of the month; "the week after" = Monday to Friday of the week after the date just mentioned.
- If they accept the dates we asked for ("confirmed as requested", "as per your dates"), the kind is dock and the date is each line's requested date.

Lines and quantities
- Map statements to PO line numbers using item words, quantities or line numbers. lines ["all"] means every open line.
- qty: the quantity in this statement; omit it when the statement covers the line's whole open quantity. When they split a line, give every part a quantity ("the rest" = open quantity minus the other parts).
- A line may list its current plan from earlier messages, as parts with ids like [10.2]. When the message changes only some of those parts ("the rest", "the balance", "the second delivery"), give the statement that part's quantity and put the ids it replaces in replaces. Parts it doesn't replace keep their dates. When the message gives the whole line one new date, omit qty and replaces.

needs_human = true, with a short reason, when the buyer must decide or answer something: a question; a proposed change other than a date (substitute, pack size, price, quantity, minimum order); cancellation or can't supply; it is unclear which line or which date is meant; a complaint or another topic. A later date on its own is NOT a reason, and neither is a line the reply doesn't mention (Arrivals asks about it separately).
no_new_info = true when the message says nothing about delivery (out of office, thanks, will revert).`;

export const TOOL_SCHEMA = {
  type: 'object',
  properties: {
    statements: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lines: { type: 'array', items: { type: 'string' }, description: 'PO line numbers, or ["all"]' },
          qty: { type: 'number', description: 'Quantity in this statement. Omit when it covers the whole open quantity.' },
          kind: { type: 'string', enum: ['ship', 'dock', 'ready', 'shipped', 'none'] },
          date: { type: 'string', description: 'YYYY-MM-DD, for a single day' },
          window_from: { type: 'string', description: 'YYYY-MM-DD, first working day of a range' },
          window_to: { type: 'string', description: 'YYYY-MM-DD, last working day of a range' },
          date_words: { type: 'string', description: 'The exact words that give the date, or ""' },
          tracking: { type: 'string', description: 'Tracking or AWB number exactly as written' },
          quote: { type: 'string', description: "The supplier's exact words for this statement" },
          replaces: { type: 'array', items: { type: 'string' }, description: 'Ids of current-plan parts this statement replaces, e.g. ["10.2"]. Omit when the line has no current plan or the statement covers the whole line.' },
        },
        required: ['lines', 'kind', 'date_words', 'quote'],
      },
    },
    needs_human: { type: 'boolean' },
    needs_human_reason: { type: 'string' },
    no_new_info: { type: 'boolean' },
    language: { type: 'string', description: 'ISO 639-1 code of the reply' },
  },
  required: ['statements', 'needs_human', 'no_new_info'],
};

const ASKED = {
  dates: 'please confirm delivery dates for the open lines',
  recheck: 'is the PO still on track for the date you gave?',
  shipped: 'the date you gave has passed: has it shipped?',
  none: 'nothing yet (the supplier wrote first)',
};

const KIND_WORDS = { ship: 'ship', dock: 'at our dock', ready: 'ready for collection', shipped: 'shipped', none: 'no date' };
const dayWords = (d) => `${weekdayName(d)} ${d}`;
/** "2,000 pcs ship Thu 2026-12-24 ("we can ship 2000 tins thu")": one part of a line's current plan, for the model. */
function planPartWords(p, uom) {
  const qty = p.qty != null ? `${Number(p.qty).toLocaleString('en-US')} ${uom || ''}`.trim() : 'all open';
  const when = p.date ? dayWords(p.date) : p.window ? `between ${dayWords(p.window.from)} and ${dayWords(p.window.to)}` : '';
  return `${qty} ${KIND_WORDS[p.kind] || p.kind}${when ? ` ${when}` : ''}${p.quote ? ` ("${p.quote}")` : ''}`;
}

/** True when the date words are only a weekday ("fri", "Monday", "on Tue"), with nothing that pins the week. */
export function isBareWeekday(words) {
  const w = String(words || '').toLowerCase().replace(/[.,!]/g, ' ').replace(/^\s*(on|am|el|le|op|il)\s+/, '').trim();
  return WEEKDAY_WORDS.some((ws) => ws.includes(w));
}

/** input: { today, locale, asked, supplierName, po: { number, orderDate, lines }, text } */
export function buildUserPrompt(input) {
  const { today, locale = 'en-GB', asked = 'dates', supplierName = 'the supplier', po, text } = input;
  const lines = (po.lines || []).filter((l) => openQty(l) > 0 && !l.cancelled);
  const rows = lines.flatMap((l) => {
    const head = `- line ${l.no}: ${Number(openQty(l)).toLocaleString('en-US')} ${l.uom || ''} ${l.description || l.material || ''}`.replace(/\s+/g, ' ')
      + `, requested at our dock by ${weekdayName(l.need)} ${l.need}`;
    const plan = (l.plan || []).map((p, i) => `[${l.no}.${i + 1}] ${planPartWords(p, l.uom)}`);
    return plan.length ? [head, `  current plan from earlier messages: ${plan.join('; ')}`] : [head];
  });
  return [
    `Today is ${weekdayName(today)} ${today}.`,
    `Supplier: ${supplierName} (date format: ${locale}).`,
    `We last asked: ${ASKED[asked] || ASKED.dates}.`,
    `PO ${po.number}${po.orderDate ? `, ordered ${po.orderDate}` : ''}. Open lines:`,
    ...rows,
    '',
    "Supplier's message:",
    '"""',
    String(text || '').slice(0, 12000),
    '"""',
    `Call ${TOOL_NAME}.`,
  ].join('\n');
}

// ---------- verbatim quote check ----------
export const norm = (s) => String(s || '')
  .normalize('NFKC')
  .replace(/^[ \t]*>+[ \t]?/gm, '')
  .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
  .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
  .replace(/[\u2010-\u2015\u2212]/g, '-')
  .replace(/\u00A0/g, ' ')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

/** True if the quote (or each fragment around an ellipsis, in order) appears in the text. */
export function quoteFound(quote, text) {
  const hay = norm(text);
  const frags = norm(quote).split(/\s*(?:\.\.\.|…)\s*/).map((f) => f.replace(/^["']|["']$/g, '').trim()).filter((f) => f.length >= 2);
  if (!frags.length) return false;
  let from = 0;
  for (const f of frags) {
    const i = hay.indexOf(f, from);
    if (i < 0) return false;
    from = i + f.length;
  }
  return true;
}

// ---------- date words check ----------
const WEEKDAY_WORDS = [
  ['sun', 'sunday', 'sonntag', 'domingo', 'zondag', 'dimanche', 'domenica'],
  ['mon', 'monday', 'montag', 'lunes', 'maandag', 'lundi', 'lunedi', 'lunedì'],
  ['tue', 'tues', 'tuesday', 'dienstag', 'martes', 'dinsdag', 'mardi', 'martedi', 'martedì'],
  ['wed', 'weds', 'wednesday', 'mittwoch', 'miercoles', 'miércoles', 'woensdag', 'mercredi', 'mercoledi', 'mercoledì'],
  ['thu', 'thur', 'thurs', 'thursday', 'donnerstag', 'jueves', 'donderdag', 'jeudi', 'giovedi', 'giovedì'],
  ['fri', 'friday', 'freitag', 'viernes', 'vrijdag', 'vendredi', 'venerdi', 'venerdì'],
  ['sat', 'saturday', 'samstag', 'sonnabend', 'sabado', 'sábado', 'zaterdag', 'samedi', 'sabato'],
];
const MONTH_WORDS = [
  ['jan', 'january', 'januar', 'jänner', 'enero', 'januari', 'janvier', 'gennaio'],
  ['feb', 'february', 'februar', 'febrero', 'februari', 'février', 'fevrier', 'febbraio'],
  ['mar', 'march', 'märz', 'maerz', 'marzo', 'maart', 'mars'],
  ['apr', 'april', 'abril', 'avril', 'aprile'],
  ['may', 'mai', 'mayo', 'mei', 'maggio'],
  ['jun', 'june', 'juni', 'junio', 'juin', 'giugno'],
  ['jul', 'july', 'juli', 'julio', 'juillet', 'luglio'],
  ['aug', 'august', 'agosto', 'augustus', 'août', 'aout'],
  ['sep', 'sept', 'september', 'septiembre', 'septembre', 'settembre'],
  ['oct', 'october', 'oktober', 'octubre', 'octobre', 'ottobre', 'okt'],
  ['nov', 'november', 'noviembre', 'novembre'],
  ['dec', 'december', 'dezember', 'diciembre', 'décembre', 'decembre', 'dicembre', 'dez'],
];
const WORD = (w) => new RegExp(`(?<![\\p{L}])${w}\\.?(?![\\p{L}])`, 'iu');
const monthIndex = (word) => MONTH_WORDS.findIndex((ws) => ws.some((w) => w === word.toLowerCase().replace(/\.$/, '')));

/** Weekday indexes named in the words (0 = Sunday). */
export function weekdaysIn(words) {
  const s = String(words || '');
  const found = new Set();
  WEEKDAY_WORDS.forEach((ws, i) => { if (ws.some((w) => WORD(w).test(s))) found.add(i); });
  return [...found];
}

/** Day/month facts stated in the words: [{ day, month|null }] (month 1–12). */
export function dayFactsIn(words, locale = 'en-GB') {
  const s = String(words || '').toLowerCase();
  const facts = [];
  const monthAlt = MONTH_WORDS.flat().map((w) => w.replace('.', '\\.')).sort((a, b) => b.length - a.length).join('|');
  let m;
  const iso = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  while ((m = iso.exec(s))) facts.push({ day: +m[3], month: +m[2], year: +m[1] });
  if (facts.length) return facts;
  const dm = new RegExp(`(?<![\\d])(\\d{1,2})(?:st|nd|rd|th|\\.|er|e)?\\s*(?:of\\s+|de\\s+)?(${monthAlt})\\.?(?![\\p{L}])`, 'giu');
  while ((m = dm.exec(s))) facts.push({ day: +m[1], month: monthIndex(m[2]) + 1 });
  const md = new RegExp(`(?<![\\p{L}])(${monthAlt})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d])`, 'giu');
  while ((m = md.exec(s))) facts.push({ day: +m[2], month: monthIndex(m[1]) + 1 });
  const num = /(?<![\d/.-])(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?(?![\d/-])/g;
  while ((m = num.exec(s))) {
    const a = +m[1];
    const b = +m[2];
    const us = /^en-us$/i.test(locale);
    facts.push(us ? { day: b, month: a } : { day: a, month: b });
  }
  if (!facts.length) {
    const ord = /(?<![\d])(\d{1,2})(?:st|nd|rd|th)(?![\p{L}])/giu;
    while ((m = ord.exec(s))) facts.push({ day: +m[1], month: null });
    const the = /\bthe\s+(\d{1,2})\b/gi;
    while ((m = the.exec(s))) facts.push({ day: +m[1], month: null });
  }
  return facts.filter((f) => f.day >= 1 && f.day <= 31 && (f.month == null || (f.month >= 1 && f.month <= 12)));
}

/** ISO week number words ("KW 3", "week 3", "wk3", "semana 3"). */
export function isoWeekIn(words) {
  const m = /(?<![\p{L}])(?:kw|week|wk|semana|woche|cw)\s*\.?\s*(\d{1,2})(?![\d])/iu.exec(String(words || ''));
  return m ? +m[1] : null;
}

export function isoWeekMonday(year, week) {
  const jan4 = `${year}-01-04`;
  return addDays(mondayOf(jan4), (week - 1) * 7);
}

/** Checks one date against the supplier's words. Returns null if fine, or a reason string. */
export function checkDateWords(date, words, locale, isWindowEnd = false) {
  const wds = weekdaysIn(words);
  if (wds.length === 1 && !isWindowEnd && !wds.includes(weekday(date))) {
    return `"${words}" names a ${WEEKDAY_WORDS[wds[0]][1]}, but ${date} is a ${weekdayName(date)}`;
  }
  const facts = dayFactsIn(words, locale);
  if (facts.length === 1 && !isWindowEnd) {
    const f = facts[0];
    const d = +date.slice(8, 10);
    const mo = +date.slice(5, 7);
    if (f.day !== d || (f.month != null && f.month !== mo) || (f.year && f.year !== +date.slice(0, 4))) {
      return `"${words}" does not match ${fmt(date)}`;
    }
  }
  return null;
}

const arr = (x) => (Array.isArray(x) ? x : []);
const str = (x) => (typeof x === 'string' ? x.trim() : '');

/**
 * Turns the model's raw tool call into trusted per-line parts.
 * Returns { lines: { [no]: { parts } }, needsHuman, reasons, noNewInfo, dropped, language }.
 * Each part: { qty|null, kind, date|null, window|null, tracking|null, quote, dateWords }.
 */
export function validateExtraction(raw, input) {
  const { today, locale = 'en-GB', po, text } = input;
  const reasons = [];
  const dropped = [];
  const open = (po.lines || []).filter((l) => openQty(l) > 0 && !l.cancelled);
  const byNo = new Map(open.map((l) => [String(l.no), l]));
  const r = raw && typeof raw === 'object' ? raw : {};
  const drop = (s, why) => { dropped.push({ quote: str(s.quote), why }); };
  const parts = new Map();

  for (const s of arr(r.statements)) {
    const quote = str(s.quote);
    if (!quote || !quoteFound(quote, text)) { drop(s, 'quote is not in the email'); continue; }
    const kind = ['ship', 'dock', 'ready', 'shipped', 'none'].includes(s.kind) ? s.kind : null;
    if (!kind) { drop(s, `unknown kind ${s.kind}`); continue; }
    let lines = arr(s.lines).map((x) => String(x).replace(/^line\s*/i, '').trim()).filter(Boolean);
    if (lines.some((x) => x.toLowerCase() === 'all')) lines = open.map((l) => String(l.no));
    if (!lines.length && open.length === 1) lines = [String(open[0].no)];
    if (!lines.length) { drop(s, 'no line given'); continue; }
    const unknown = lines.filter((x) => !byNo.has(x));
    if (unknown.length) { drop(s, `line ${unknown.join(', ')} is not an open line on this PO`); continue; }
    const qty = Number.isFinite(s.qty) && s.qty > 0 ? s.qty : null;
    if (qty != null && lines.length > 1) { drop(s, 'a quantity was given for several lines at once'); continue; }

    const words = str(s.date_words);
    let date = isISO(str(s.date)) ? str(s.date) : null;
    let window = isISO(str(s.window_from)) && isISO(str(s.window_to)) ? { from: str(s.window_from), to: str(s.window_to) } : null;
    if (date && window) window = null;
    if (kind === 'none') { date = null; window = null; }
    // "ships Monday" said on a Monday means next week: recording today would look on time when it isn't.
    if (date === today && ['ship', 'dock', 'ready'].includes(kind) && isBareWeekday(words)) date = addDays(date, 7);
    if (['ship', 'dock', 'ready'].includes(kind) && !date && !window) { drop(s, 'no usable date'); continue; }

    const minDay = addDays(today, kind === 'shipped' ? -60 : -3);
    const maxDay = addDays(today, 400);
    const bad = (d) => d < minDay || d > maxDay;
    if (date && bad(date)) { drop(s, `${date} is not a plausible ${kind} date`); continue; }
    if (window && (window.from > window.to || bad(window.from) || bad(window.to) || window.to > addDays(window.from, 45))) {
      drop(s, 'implausible date range'); continue;
    }
    if (date) {
      const why = checkDateWords(date, words || quote, locale);
      if (why) { drop(s, why); continue; }
    }
    if (window) {
      const wk = isoWeekIn(words || quote);
      if (wk) {
        const mon = isoWeekMonday(+window.from.slice(0, 4), wk);
        const monNext = isoWeekMonday(+window.from.slice(0, 4) + 1, wk);
        if (window.from !== mon && window.from !== monNext) { drop(s, `week ${wk} does not start on ${window.from}`); continue; }
      }
    }
    for (const no of lines) {
      const line = byNo.get(no);
      if (qty != null && qty > openQty(line)) { drop(s, `quantity ${qty} is more than the ${openQty(line)} open on line ${no}`); continue; }
      const list = parts.get(no) || [];
      const replaces = arr(s.replaces).map((x) => String(x).trim()).filter((id) => {
        const m = /^(.+)\.(\d+)$/.exec(id);
        return m && m[1] === no && +m[2] >= 1 && +m[2] <= (line.plan || []).length;
      });
      list.push({ qty, kind, date, window, tracking: str(s.tracking) || null, quote, dateWords: words, ...(replaces.length ? { replaces } : {}) });
      parts.set(no, list);
    }
  }

  const lines = {};
  for (const [no, list] of parts) {
    const line = byNo.get(no);
    let ps = mergeShipAndDock(list);
    if (ps.length > 1) {
      const explicit = ps.filter((p) => p.qty != null).reduce((a, p) => a + p.qty, 0);
      const nulls = ps.filter((p) => p.qty == null);
      if (explicit > openQty(line)) { reasons.push(`The quantities for line ${no} add up to more than is open`); continue; }
      if (nulls.length === 1) nulls[0].qty = openQty(line) - explicit;
      else if (nulls.length > 1) { reasons.push(`More than one undated remainder for line ${no}`); continue; }
      if (ps.some((p) => p.qty <= 0)) { reasons.push(`Line ${no} quantities don't add up`); continue; }
    }
    // One part for the whole open quantity is the same statement with or without the number.
    if (ps.length === 1 && ps[0].qty === openQty(line)) ps[0].qty = null;
    ps = ps.sort((a, b) => (a.date || a.window?.from || '9999').localeCompare(b.date || b.window?.from || '9999'));
    lines[no] = { parts: ps };
  }

  if (dropped.length) reasons.push(`Couldn't verify: ${dropped.map((d) => d.why).join('; ')}`);
  if (r.needs_human) reasons.unshift(str(r.needs_human_reason) || 'The supplier asked something or proposed a change');
  const anything = Object.keys(lines).length > 0;
  return {
    lines,
    needsHuman: Boolean(r.needs_human) || dropped.length > 0 || reasons.length > 0,
    reasons,
    noNewInfo: Boolean(r.no_new_info) && !anything && !r.needs_human && dropped.length === 0,
    dropped,
    language: str(r.language) || null,
  };
}

/** "ships Fri, with you Tue" for the same goods → one dock part (the arrival date is what matters). */
function mergeShipAndDock(list) {
  const out = [...list];
  for (const d of list.filter((p) => p.kind === 'dock')) {
    const i = out.findIndex((p) => p !== d && p.kind === 'ship' && p.qty === d.qty
      && (p.date || p.window?.to) <= (d.date || d.window?.to));
    if (i >= 0) out.splice(i, 1);
  }
  return out;
}
