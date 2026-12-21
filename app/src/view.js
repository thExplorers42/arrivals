// View models for the Arrivals panel, the Arrivals queue page and the collapsed lozenge.
// The UI only renders what these return, so the wording lives in one place.
import { fmt, fmtWindow, workdaysBetween } from './core/dates.js';
import { openQty } from './core/plan.js';

const n = (x) => Number(x).toLocaleString('en-US');
const plural = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

export function lozenge(po) {
  const s = po.summary || {};
  if (po.agent?.needsYou) return { label: 'Needs you', type: 'new' };
  if (s.risk === 'done') return { label: 'Received', type: 'success' };
  if (s.risk === 'late') return { label: `${plural(s.daysLate, 'working day')} late`, type: 'removed' };
  const waiting = (po.lines || []).some((l) => l.risk !== 'done' && (l.state === 'awaiting' || l.state === 'noDate'));
  if (s.risk === 'atRisk') return { label: waiting ? 'No date, at risk' : 'At risk', type: 'moved' };
  if (waiting) return { label: po.agent?.lastAsked ? 'Waiting for reply' : 'Not asked yet', type: 'default' };
  return { label: 'On track', type: 'success' };
}

/** The collapsed Arrivals panel's label: the date people ask about. */
export function contextLabel(po, today) {
  const s = po.summary || {};
  if (s.risk === 'done') return 'All received';
  return s.expected ? `Expected ${fmt(s.expected, today)}` : 'No date yet';
}

const RISK_LABEL = { late: 'Late', atRisk: 'At risk', unknown: 'No date', onTrack: 'On track', done: 'Received' };
const RISK_RANK = { late: 0, atRisk: 1, unknown: 2, onTrack: 3, done: 4 };
const RISK_TYPE = { late: 'removed', atRisk: 'moved', unknown: 'default', onTrack: 'success', done: 'success' };

/** "Ships Fri 9 Jan" / "2,000 ship Fri 9 Jan · 2,000 week of 11 Jan" / "No date yet". */
export function promisedText(line, today) {
  const plan = line.plan || [];
  if (line.risk === 'done') return line.state === 'cancelled' ? 'Cancelled' : `Received ${fmt(line.receipts?.at(-1)?.date, today)}`;
  if (!plan.length) return 'No date yet';
  return plan.map((p) => {
    const q = p.qty != null && plan.length > 1 ? `${n(p.qty)} ` : '';
    const when = p.date ? fmt(p.date, today) : p.window ? fmtWindow(p.window, today) : '';
    switch (p.kind) {
      case 'ship': return `${q}ship${q ? '' : 's'} ${when}`;
      case 'dock': return `${q}at dock ${when}`;
      case 'ready': return `${q}ready ${when}`;
      case 'shipped': return `${q}shipped${p.date ? ` ${when}` : ''}`;
      default: return `${q}no date`;
    }
  }).join(' · ').replace(/^./, (c) => c.toUpperCase());
}

/** "Waiting for Tom Reyes's reply since Fri 18 Dec." when Arrivals asked and nobody answered yet. */
function waitingText(po, today) {
  const a = po.agent || {};
  if (!a.lastAsked || (a.lastReply && a.lastReply >= a.lastAsked)) return null;
  const who = po.contact?.name || po.supplierName;
  return `Waiting for ${/s$/i.test(who) ? `${who}'` : `${who}'s`} reply since ${fmt(a.lastAsked, today)}.`;
}

export function supplierRecordText(s) {
  if (!s) return null;
  const slip = s.slip || {};
  const lead = s.lead || {};
  // The same statistic the Expected sentence adds (median over all promises, on-time ones count as 0), so the
  // panel never shows two different "median" numbers for one supplier.
  const kept = slip.n ? `Kept ${slip.n - slip.late} of their last ${plural(slip.n, 'promise')}${slip.median > 0 ? `; at the median their promises run ${plural(Math.round(slip.median), 'day')} late` : ''}` : 'No promises on record yet';
  const usual = lead.n ? `Usually delivers ${Math.round(lead.p50)} days after the order (most in ${Math.round(lead.p20)}–${Math.round(lead.p80)} days, last ${n(lead.n)} orders)` : null;
  return { kept, usual, reliable: s.reliable !== false, transitDays: s.transitDays };
}

/** "Next: a reminder to Hollis Can Co. in the next hourly run" — the agent's next step in words. */
function nextStepText(next, name, today) {
  if (!next) return null;
  const when = next.nextCheck ? fmt(next.nextCheck, today) : null;
  switch (next.action) {
    // Every action except 'none' is due now: the hourly run does it within working hours.
    case 'ask': return `Next: Arrivals asks ${name} for dates in its next working-hours run.`;
    case 'nudge': return `Next: Arrivals sends ${name} a reminder in its next working-hours run.`;
    case 'followUp': return `Next: Arrivals asks ${name} for the missing date in its next working-hours run.`;
    case 'recheck': return `Next: Arrivals checks with ${name} that the date still holds, in its next working-hours run.`;
    case 'askShipped': return `Next: Arrivals asks ${name} whether it has shipped, in its next working-hours run.`;
    case 'handToBuyer': return `Next: Arrivals hands this PO to you. ${next.reason.replace(/\.$/, '')}.`;
    case 'none': return when ? `Next check ${when}.` : null;
    default: return null;
  }
}

export function panelView(po, { settings, supplier, supplierRecord, today, next = null, viewer = null }) {
  const s = po.summary || {};
  const a = po.agent || {};
  const open = (po.lines || []).filter((l) => l.risk !== 'done');
  const worst = (po.lines || []).find((l) => l.no === s.line) || open[0] || po.lines[0];
  const headline = s.risk === 'done'
    ? 'All lines received'
    : worst?.expected?.date
      ? `Expected ${fmt(worst.expected.date, today)} · needed ${fmt(worst.need, today)}`
      : `No date yet · needed ${fmt(worst?.need, today)}`;
  const multi = (po.lines || []).length > 1;
  // When every open line is in the same position, say so instead of naming one line.
  const alike = worst ? open.filter((l) => l.risk === worst.risk && l.need === worst.need
    && l.expected?.date === worst.expected?.date && l.expected?.high === worst.expected?.high) : [];
  const all = multi && open.length > 1 && alike.length === open.length;
  const ln = all ? (open.length === 2 ? 'Both lines' : `All ${open.length} lines`) : multi && worst ? `Line ${worst.no}` : 'It';
  const [is, has] = all ? ['are', 'have'] : ['is', 'has'];
  let sub = null;
  if (s.risk === 'late') sub = `${ln} ${is} ${plural(worst.daysLate || s.daysLate || 0, 'working day')} late.`;
  else if (s.risk === 'atRisk') sub = worst?.expected?.date ? `${ln} could arrive as late as ${fmt(worst.expected.high, today)}.` : `${ln} ${has} no date yet.`;
  else if (s.risk === 'unknown') sub = 'No date from the supplier yet, and no order history to estimate from.';
  else if (s.risk === 'onTrack') {
    const spare = worst?.expected?.date ? workdaysBetween(worst.expected.date, worst.need) : null;
    sub = open.length > 1 ? `All ${open.length} open lines are expected in time.` : spare > 0 ? `${plural(spare, 'working day')} to spare.` : 'Expected the day it is needed.';
  } else if (s.risk === 'done') {
    const last = (po.lines || []).flatMap((l) => l.receipts || []).map((r) => r.date).sort().at(-1);
    sub = last ? `Last delivery ${fmt(last, today)}.` : null;
  }
  const latestQuote = (po.lines || []).flatMap((l) => (l.plan || []).filter((p) => p.quote).map((p) => ({ text: p.quote, by: p.source?.by || null, at: p.at || '' })))
    .sort((x, y) => (x.at < y.at ? 1 : -1))[0] || null;
  const handler = a.needsYou
    ? { who: 'you', label: 'Needs you', text: a.reason, quote: latestQuote }
    : a.mode === 'buyer'
      ? (a.takenById && viewer && a.takenById !== viewer
        // Someone else on the team took it over: say who, so a colleague opening the PO isn't told it's theirs.
        ? { who: 'buyer', label: `${a.takenBy || 'A colleague'} is handling this PO`, text: 'Arrivals records what the supplier says but sends nothing until the PO is handed back.' }
        : { who: 'you', label: "You're handling this PO", text: 'Arrivals records what the supplier says but sends nothing until you hand it back.' })
      : s.risk === 'done'
        ? { who: 'nobody', label: 'Nothing left to follow up', text: 'Every line has been received.' }
        : {
          who: 'arrivals', label: 'Arrivals is handling this PO',
          text: waitingText(po, today) || (next?.action === 'none' && next.reason && next.reason !== 'Nothing to do' && !/^Next check/.test(next.reason) ? `${next.reason}.` : null),
          next: waitingText(po, today) && next?.action === 'none' && next.nextCheck
            ? ((a.nudges || 0) < (settings?.policy?.maxNudges ?? 2)
              ? `If there's no reply, Arrivals sends a reminder on ${fmt(next.nextCheck, today)}.`
              : `If there's no reply by ${fmt(next.nextCheck, today)}, Arrivals hands this PO to you.`)
            : nextStepText(next, po.supplierName, today) || (a.nextCheck ? `Next check ${fmt(a.nextCheck, today)}.` : null),
        };
  const lines = (po.lines || []).map((l) => {
    const parts = l.parts || [];
    const why = parts.filter((p) => p.why).map((p) => (parts.length > 1 && p.qty ? `${n(p.qty)} ${l.uom}: ${p.why}` : p.why));
    const quotes = (l.plan || []).filter((p) => p.quote).map((p) => ({ text: p.quote, how: p.source?.type || 'email', by: p.source?.by || null, day: p.at ? fmt(p.at, today) : null }));
    return {
      no: l.no, description: l.description, qty: `${n(l.qty)} ${l.uom || ''}`.trim(), open: openQty(l), uom: l.uom,
      need: fmt(l.need, today), neededFor: l.neededFor || null,
      promised: promisedText(l, today),
      expected: l.expected?.date ? fmt(l.expected.date, today) : '—',
      range: l.expected?.low && l.expected?.high && l.expected.low !== l.expected.high ? `${fmt(l.expected.low, today)} – ${fmt(l.expected.high, today)}` : null,
      upTo: l.expected?.date && l.expected?.high && l.expected.high > l.expected.date ? fmt(l.expected.high, today) : null,
      risk: { label: l.risk === 'late' ? `${plural(l.daysLate, 'working day')} late` : RISK_LABEL[l.risk] || l.risk, type: RISK_TYPE[l.risk] || 'default' },
      state: l.state, why, quotes,
      slips: l.slips || 0,
      history: (l.promises || []).slice(-5).map((p) => `${fmt(p.at, today)}: ${p.date ? fmt(p.date, today) : p.window ? fmtWindow(p.window, today) : ''} (${p.kind})`),
      received: l.received ? `${n(l.received)} of ${n(l.qty)} received` : null,
      daysToNeed: workdaysBetween(today, l.need),
    };
  });
  // One explanation for the whole PO when every open line has the same one (e.g. no date yet, same history).
  const openViews = lines.filter((l) => l.state !== 'received' && l.state !== 'cancelled');
  const sharedWhy = openViews.length > 1 && openViews.every((l) => JSON.stringify(l.why) === JSON.stringify(openViews[0].why)) ? openViews[0].why : null;
  if (sharedWhy) for (const l of openViews) l.why = [];
  const lateLine = open.find((l) => l.risk === 'late');
  const actions = {
    askNow: a.mode !== 'buyer' && !a.needsYou && s.risk !== 'done',
    accept: Boolean(a.needsYou) && Boolean(lateLine || open.some((l) => l.risk === 'atRisk')),
    handle: Boolean(a.needsYou) || (a.mode !== 'buyer' && s.risk !== 'done'),
    handBack: a.mode === 'buyer' || Boolean(a.needsYou),
    expedite: Boolean(lateLine) || Boolean(a.needsYou && open.some((l) => l.risk === 'atRisk')),
    expediteLine: (lateLine || open.find((l) => l.risk === 'atRisk'))?.no || null,
    primary: a.needsYou ? (lateLine ? 'expedite' : 'handle') : a.mode === 'buyer' ? 'handBack' : 'askNow',
  };
  const log = [...(po.log || [])].reverse().slice(0, 10).map((e) => ({
    id: e.id, day: e.day ? fmt(e.day, today) : '', by: e.by, text: e.text, kind: e.kind, canUndo: Boolean(e.undo) && !e.undone && (e.kind === 'statement' || e.kind === 'receipt'), undone: Boolean(e.undone),
  }));
  return {
    tracked: true, number: po.number, supplierName: po.supplierName, contactName: po.contact?.name || null, sample: Boolean(po.sample),
    headline, sub, summary: s.text, lozenge: lozenge(po), handler, lines, why: sharedWhy, actions, log,
    supplier: supplierRecordText(supplier), bpi: supplierRecord?.bpiVendor ? { vendor: supplierRecord.bpiVendor, category: supplierRecord.category } : null,
    lastReading: po.lastReading ? { ...po.lastReading, day: fmt(po.lastReading.at?.slice(0, 10), today) } : null,
    sendAs: settings?.sendAs || 'buyer', buyerName: po.buyer?.name || settings?.buyer?.name || null,
  };
}

export function queueRows(issues, { suppliers, today, assess = (po) => po }) {
  const byKey = Object.fromEntries((suppliers || []).map((s) => [s.key, s]));
  const rows = [];
  const pos = [];
  for (const i of issues) {
    const po = i.properties?.arrivals ? assess(i.properties.arrivals, byKey[i.properties.arrivals.supplierKey]) : null;
    if (!po) continue;
    const loz = lozenge(po);
    pos.push({ key: i.key, needsYou: Boolean(po.agent?.needsYou), risk: po.summary?.risk, mode: po.agent?.mode || 'auto' });
    for (const l of po.lines || []) {
      rows.push({
        key: i.key, po: po.number, supplier: po.supplierName, supplierKey: po.supplierKey, line: l.no, lines: po.lines.length,
        material: l.description, qty: `${n(l.qty)} ${l.uom || ''}`.trim(),
        needIso: l.need, need: fmt(l.need, today), promised: promisedText(l, today),
        expected: l.risk === 'done' ? '—' : l.expected?.date ? fmt(l.expected.date, today) : '—',
        expectedIso: l.risk === 'done' ? null : l.expected?.date || null,
        rank: `${RISK_RANK[l.risk] ?? 9}:${l.need || '9999'}`,
        risk: { label: l.risk === 'late' ? `${plural(l.daysLate, 'working day')} late` : RISK_LABEL[l.risk] || '', type: RISK_TYPE[l.risk] || 'default' },
        riskKey: l.risk, needsYou: Boolean(po.agent?.needsYou), reason: po.agent?.needsYou ? po.agent.reason : null,
        handler: po.agent?.needsYou ? 'Needs you' : po.agent?.mode === 'buyer' ? (i.fields?.assignee?.displayName || po.agent?.takenBy || 'Buyer') : 'Arrivals',
        poLozenge: loz, reliable: byKey[po.supplierKey]?.stats?.reliable !== false,
      });
    }
  }
  rows.sort((x, y) => (x.needIso < y.needIso ? -1 : x.needIso > y.needIso ? 1 : x.po.localeCompare(y.po)));
  const open = rows.filter((r) => r.riskKey !== 'done');
  return {
    rows,
    counts: {
      needsYou: pos.filter((p) => p.needsYou).length,
      atRisk: open.filter((r) => r.riskKey === 'late' || r.riskKey === 'atRisk').length,
      open: open.length,
      handledByArrivals: pos.filter((p) => !p.needsYou && p.mode === 'auto' && p.risk !== 'done').length,
    },
  };
}
