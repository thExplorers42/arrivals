// The Arrivals agent: reads supplier replies, decides the next step, writes to suppliers in the open
// JSM thread (as the buyer, disclosed), and hands POs to the buyer when a person must decide.
import { readReply } from './llm.js';
import { adfToText, addComment, assign, getIssue, moveTo, setReporter, userName } from './jira.js';
import { getSettings, getSupplier, learn, loadPO, recordUsage, savePO, supplierCtx, today, unlearn, usageToday, withLock } from './store.js';
import { assessPO } from './core/plan.js';
import { addLog, applyStatements, receive, undo as undoEntry } from './core/apply.js';
import { afterReply, decide, handOffQuote, handOffResolved, isEmailAction } from './core/rules.js';
import * as T from './core/templates.js';
import { fmt } from './core/dates.js';

const DAILY_READ_LIMIT = 400; // LLM readings per site per day (cost guard)

const ASKED_FOR = { ask: 'dates', nudge: 'dates', followUp: 'dates', recheck: 'recheck', askShipped: 'shipped' };
const NO_ANSWER_NEEDED = new Set(['readBack', 'recheck']);

async function context(po, settings) {
  const st = settings || (await getSettings());
  const sup = await getSupplier(po.supplierKey);
  const sctx = supplierCtx(sup, po.supplierName);
  const t = today(st);
  return { st, sup, sctx, t, ctx: { today: t, holidays: st?.holidays || [], supplier: sctx, policy: st?.policy } };
}

const buyerOf = (po, st) => po.buyer || st?.buyer || null;

/** Posts a supplier-facing message (public comment) as the buyer, after making the contact the reporter. */
async function sendToSupplier(issueKey, po, kind, payload, { st, t, by, outbox }) {
  const buyer = buyerOf(po, st);
  // "Ask now" from someone on the team goes out from that person, never as someone else.
  const from = by?.accountId ? by : buyer;
  const contact = po.contact || {};
  if (!contact.accountId) throw new Error('This PO has no supplier contact yet');
  if (!po.agent?.contactedAt) {
    const issue = await getIssue(issueKey, 'reporter');
    if (issue?.fields?.reporter?.accountId !== contact.accountId) await setReporter(issueKey, contact.accountId);
  }
  const args = { po, contactName: contact.name, buyerName: from?.name || buyer?.name || 'Purchasing', today: t, ...payload };
  const adf = { ask: T.ask, nudge: T.nudge, followUp: T.followUp, recheck: T.recheck, askShipped: T.askShipped, readBack: T.readBack }[kind](args);
  // Questions go out as the buyer, so suppliers answer a person. Read-backs and on-track checks need no answer
  // ("Reply if that's not right"), so they come from Arrivals itself: the app isn't on the service team, so JSM's
  // own comment rule leaves the request's status alone and the Supplier reply SLA doesn't start counting.
  const needsAnswer = !NO_ANSWER_NEEDED.has(kind);
  const asPerson = needsAnswer && st?.sendAs === 'buyer' && from?.accountId;
  const as = asPerson ? from.accountId : 'app';
  await addComment(issueKey, adf, { internal: false, as, marker: { kind } });
  outbox?.push(adfToText(adf));
  // Like "Respond to customer" in JSM: the request now waits for the supplier.
  if (needsAnswer) await moveTo(issueKey, ['Waiting for customer'], as === 'app' ? ['app'] : [as, 'app']);
  const agent = { ...(po.agent || {}), contactedAt: po.agent?.contactedAt || t, lastEmail: t };
  const what = {
    ask: `Asked ${po.supplierName} for dates`, nudge: `Reminded ${po.supplierName}`, followUp: `Asked ${po.supplierName} for a date for the open lines`,
    recheck: `Checked with ${po.supplierName} that the date still holds`, askShipped: `Asked ${po.supplierName} whether it has shipped`, readBack: `Read the dates back to ${po.supplierName}`,
  }[kind];
  const asker = by?.name ? `${by.name}${by.via ? ` via ${by.via}` : ''}` : 'Arrivals';
  return addLog({ ...po, agent }, { at: new Date().toISOString(), day: t, kind: 'email', by: asker, text: `${what}${as === 'app' ? '' : ` (sent as ${from?.name})`}` });
}

/** Assigns the PO to the buyer with one internal note saying why. */
async function handOff(issueKey, po, { reason, key, quote, done, also }, { st, t }) {
  const buyer = buyerOf(po, st);
  if (buyer?.accountId) await assign(issueKey, buyer.accountId).catch((e) => console.log('assign failed', e.message));
  const late = /^(late|overdue):/.test(String(key || ''));
  await addComment(issueKey, T.handOffNote({ reason, quote, supplierName: po.supplierName, done, late }), { internal: true, marker: { kind: 'handOff' } });
  const agent = { ...(po.agent || {}), needsYou: true, reason, handedFor: key || `${t}:${reason}`, handedAt: t, handedAlso: !!also };
  return addLog({ ...po, agent }, { at: new Date().toISOString(), day: t, kind: 'handOff', by: 'Arrivals', text: `Handed to ${buyer?.name || 'the buyer'}: ${reason}` });
}

/** Ends a lateness hand-off that new dates resolved: unassigns the buyer and says why in one internal note. */
async function backFromBuyer(issueKey, po, { t }) {
  await assign(issueKey, null).catch((e) => console.log('unassign failed', e.message));
  const open = (po.lines || []).filter((l) => l.risk !== 'done' && l.expected?.date);
  const dates = open.map((l) => `line ${l.no} ${fmt(l.expected.date, t)}`).join(', ');
  await addComment(issueKey, T.agentNote(`Back with Arrivals: the new dates are in time${dates ? ` (expected ${dates})` : ''}. Nothing needs you on this PO now.`), { internal: true, marker: { kind: 'backFromBuyer' } });
  const agent = { ...(po.agent || {}), needsYou: false, reason: null, handedFor: null };
  return addLog({ ...po, agent }, { at: new Date().toISOString(), day: t, kind: 'handBack', by: 'Arrivals', text: 'The new dates are in time, so the PO is back with Arrivals' });
}

/** Runs one decided action. Returns the updated (unsaved) PO. */
async function execute(issueKey, po, d, env) {
  const a = { ...(po.agent || {}) };
  if (isEmailAction(d.action)) {
    const lines = d.lines || po.lines.filter((l) => l.risk !== 'done').map((l) => l.no);
    let out = await sendToSupplier(issueKey, po, d.action, { lines, changes: d.changes || [], count: (a.nudges || 0) + 1 }, env);
    const ag = { ...out.agent, askKind: ASKED_FOR[d.action], lastAsked: env.t };
    if (d.action === 'nudge') ag.nudges = (a.nudges || 0) + 1;
    if (d.action === 'ask') { ag.nudges = 0; ag.followUps = 0; }
    if (d.action === 'followUp') ag.followUps = (a.followUps || 0) + 1;
    if (d.action === 'recheck') ag.recheckedFor = d.key;
    if (d.action === 'askShipped') ag.shippedAskedFor = d.key;
    out = { ...out, agent: ag };
    return out;
  }
  if (d.action === 'handToBuyer') {
    return handOff(issueKey, po, { reason: d.reason, key: d.key, quote: handOffQuote(po, d.lines) }, env);
  }
  if (d.action === 'done' && !po.agent?.doneAt) {
    const buyer = buyerOf(po, env.st);
    await moveTo(issueKey, ['Resolved', 'Done', 'Closed'], ['app', ...(buyer?.accountId ? [buyer.accountId] : [])]);
    return addLog({ ...po, agent: { ...a, doneAt: env.t } }, { at: new Date().toISOString(), day: env.t, kind: 'done', by: 'Arrivals', text: 'All lines received' });
  }
  return po;
}

/** Reads a supplier's words (email reply, or one the buyer added), records them, and takes the next step. */
export async function handleSupplierText(issueKey, { text, source }) {
  return withLock(issueKey, async () => {
    const po = await loadPO(issueKey);
    if (!po) return { ok: false, error: 'Not an Arrivals PO' };
    const env = await context(po);
    const { st, sctx, t } = env;
    const used = await usageToday();
    let reading;
    if (used.calls >= DAILY_READ_LIMIT) {
      reading = { result: { lines: {}, needsHuman: true, reasons: ["Arrivals' daily reading limit was reached"], noNewInfo: false, dropped: [] }, usage: {}, ms: 0, model: null };
    } else {
      reading = await readReply({
        today: t, locale: sctx.locale, asked: po.agent?.askKind || 'none', supplierName: po.supplierName, po, text,
      }, { model: st?.model });
      await recordUsage(reading.usage);
    }
    const ext = reading.result;
    let { po: next, changes } = applyStatements(po, ext, { today: t, source, transitDays: sctx.transitDays, holidays: st?.holidays || [] });
    next = {
      ...next,
      agent: { ...(next.agent || {}), lastReply: t, nudges: 0, ...(ext.noNewInfo ? {} : {}) },
      lastReading: {
        at: new Date().toISOString(), source: source?.type || 'email', commentId: source?.commentId || null, by: source?.name || null,
        model: reading.model, ms: reading.ms, tokens: (reading.usage?.input_tokens || 0) + (reading.usage?.output_tokens || 0),
        needsHuman: ext.needsHuman, reasons: ext.reasons, dropped: ext.dropped, noNewInfo: ext.noNewInfo,
        changes: changes.map((c) => ({ no: c.no, text: c.text, slipped: c.slipped })),
      },
    };
    if (!changes.length) {
      next = addLog(next, {
        at: new Date().toISOString(), day: t, kind: 'reply', by: source?.name || po.supplierName, source: source?.type || 'email',
        text: ext.noNewInfo ? 'Reply with no delivery news' : ext.needsHuman ? `Reply needs you: ${ext.reasons[0] || ''}` : 'Reply read; nothing changed',
      });
    }
    let assessed = assessPO(next, env.ctx);
    const step = afterReply(ext, assessed, env.ctx);
    // Handed over because a line was late, and the new dates are in time: that decision is gone. The PO goes
    // back to Arrivals, or, when the reply raises something else, the new reason replaces the old one below.
    if (handOffResolved(next.agent, ext, assessed)) {
      if (step.action === 'handToBuyer') next = { ...next, agent: { ...next.agent, needsYou: false } };
      else next = await backFromBuyer(issueKey, assessed, env);
      assessed = assessPO(next, env.ctx);
    }
    const auto = (next.agent?.mode || 'auto') === 'auto';
    // What Arrivals actually did with the reply (the rules' step isn't carried out while the buyer handles the PO).
    let did = auto ? 'none' : 'buyerHandling';
    if (step.action === 'handToBuyer' && !next.agent?.needsYou) {
      did = 'handToBuyer';
      const quote = (step.lines?.length && handOffQuote(assessed, step.lines)) || changes.flatMap((c) => c.after.map((p) => p.quote)).filter(Boolean)[0] || ext.dropped[0]?.quote || String(text).slice(0, 160);
      let done = null;
      let handed = assessed;
      if (auto && step.alsoSend?.action === 'followUp') {
        handed = assessPO(await execute(issueKey, assessed, { action: 'followUp', lines: step.alsoSend.lines, changes }, env), env.ctx);
        done = `Arrivals wrote back to confirm what was noted and asked for a date for ${step.alsoSend.lines.length > 1 ? `lines ${step.alsoSend.lines.join(', ')}` : `line ${step.alsoSend.lines[0]}`}. The late date is your call.`;
      } else if (auto && step.alsoSend?.action === 'readBack' && st?.readBack !== false && changes.length) {
        handed = assessPO(await sendToSupplier(issueKey, assessed, 'readBack', { changes }, env), env.ctx);
        done = 'Arrivals wrote back to confirm what was noted. The late date is your call.';
      }
      next = await handOff(issueKey, handed, { reason: step.reason, key: step.key, quote, done, also: step.also }, env);
    } else if (auto && !next.agent?.needsYou && step.action === 'followUp') {
      next = await execute(issueKey, assessed, { action: 'followUp', lines: step.lines, changes }, env);
      did = 'followUp';
    } else if (auto && !next.agent?.needsYou && step.action === 'readBack' && st?.readBack !== false && changes.length) {
      next = await sendToSupplier(issueKey, assessed, 'readBack', { changes }, env);
      did = 'readBack';
    }
    const saved = await savePO(issueKey, next, { settings: st, supplier: env.sup });
    return { ok: true, step: did, reason: step.reason || null, changes: saved.lastReading?.changes || [], needsHuman: ext.needsHuman, reasons: ext.reasons, po: saved };
  });
}

/** One agent step for one PO (hourly, or "Ask now"). */
export async function runAgent(issueKey, { trigger = 'hourly', settings, by = null } = {}) {
  return withLock(issueKey, async () => {
    const po = await loadPO(issueKey);
    if (!po) return { ok: false, error: 'Not an Arrivals PO' };
    const env = { ...(await context(po, settings)), by, outbox: [] };
    const assessed = assessPO(po, env.ctx);
    let d = decide(assessed, env.ctx);
    if (trigger === 'askNow') {
      const who = by?.name ? `${by.name}${by.via ? ` via ${by.via}` : ''}` : 'the buyer';
      const undated = assessed.lines.filter((l) => l.risk !== 'done' && (l.state === 'awaiting' || l.state === 'noDate'));
      if (!['ask', 'nudge', 'followUp', 'recheck', 'askShipped'].includes(d.action)) {
        d = undated.length
          ? { action: assessed.agent?.lastAsked ? 'nudge' : 'ask', lines: undated.map((l) => l.no), reason: `Asked now by ${who}` }
          : { action: 'recheck', lines: assessed.lines.filter((l) => l.risk !== 'done').map((l) => l.no), reason: `Checked now by ${who}`, key: `recheck:now:${env.t}` };
      }
    }
    let next = await execute(issueKey, assessed, d, env);
    next = { ...next, agent: { ...(next.agent || {}), nextCheck: d.nextCheck || null, lastDecision: { day: env.t, action: d.action, reason: d.reason, trigger } } };
    const saved = await savePO(issueKey, next, { settings: env.st, supplier: env.sup });
    return { ok: true, action: d.action, reason: d.reason, sent: env.outbox[0] || null, po: saved };
  });
}

/**
 * Someone on the team wrote to the supplier in the thread: Arrivals steps back. Like "I'll handle it", the PO
 * goes to that person's Assigned to me queue, unless someone already has it.
 */
export async function buyerTookOver(issueKey, author) {
  const id = author?.accountId || null;
  const name = author?.displayName || (id ? await userName(id).catch(() => null) : null);
  return withLock(issueKey, async () => {
    const po = await loadPO(issueKey);
    if (!po || po.agent?.mode === 'buyer') return po;
    const env = await context(po);
    const issue = await getIssue(issueKey, 'assignee').catch(() => null);
    if (id && issue && !issue.fields?.assignee) await assign(issueKey, id).catch(() => null);
    const next = addLog({ ...po, agent: { ...(po.agent || {}), mode: 'buyer', needsYou: false, takenBy: name, takenById: id } }, {
      at: new Date().toISOString(), day: env.t, kind: 'mode', by: name || 'Buyer',
      text: `${name || 'The buyer'} wrote to the supplier, so Arrivals stepped back`,
    });
    return savePO(issueKey, next, { settings: env.st, supplier: env.sup });
  });
}

/** Buyer decisions from the Arrivals panel. */
export async function buyerDecision(issueKey, decision, { user, text, lineNo, qty, date, as = 'user' } = {}) {
  return withLock(issueKey, async () => {
    const po = await loadPO(issueKey);
    if (!po) throw new Error('Not an Arrivals PO');
    const env = await context(po);
    const { t } = env;
    const who = user?.displayName || 'Buyer';
    const log = (p, text2) => addLog(p, { at: new Date().toISOString(), day: t, kind: 'decision', by: who, text: text2 });
    let next = po;
    const ag = { ...(po.agent || {}) };
    switch (decision) {
      case 'accept':
        next = log({ ...po, agent: { ...ag, needsYou: false, reason: null, accepted: t } }, `${who} accepted the new date${(po.lines || []).length > 1 ? 's' : ''}`);
        await assign(issueKey, null).catch(() => null);
        break;
      case 'handle':
        next = log({ ...po, agent: { ...ag, mode: 'buyer', needsYou: false, takenBy: user?.displayName || null, takenById: user?.accountId || null } }, `${who} is handling this PO`);
        if (user?.accountId) await assign(issueKey, user.accountId).catch(() => null);
        break;
      case 'handBack':
        next = log({ ...po, agent: { ...ag, mode: 'auto', needsYou: false, reason: null, nudges: 0, followUps: 0, lastAsked: ag.lastAsked, takenBy: null, takenById: null } }, `${who} handed the PO back to Arrivals`);
        await assign(issueKey, null).catch(() => null);
        break;
      case 'expedite': {
        if (!text?.trim()) throw new Error('The message is empty');
        await addComment(issueKey, T.plainDoc(text.trim()), { internal: false, as, marker: { kind: 'expedite', by: 'buyer' } });
        await moveTo(issueKey, ['Waiting for customer'], [as, 'app']);
        next = log({ ...po, agent: { ...ag, mode: 'buyer', needsYou: false, lastAsked: t, askKind: 'dates', takenBy: user?.displayName || null, takenById: user?.accountId || null } }, `${who} asked ${po.supplierName} to expedite`);
        break;
      }
      case 'receive': {
        const r = receive(po, lineNo, qty == null ? null : Number(qty), date || t, { by: who, source: 'panel' });
        next = r.po;
        await learn(po.supplierKey, { ...r.learned, ref: next.log?.at(-1)?.id });
        break;
      }
      case 'undo': {
        const entry = (po.log || []).find((e) => e.id === text);
        const r = undoEntry(po, text);
        if (!r.ok) throw new Error('Nothing to undo');
        if (entry?.kind === 'receipt') await unlearn(po.supplierKey, entry.id);
        next = log(r.po, `${who} undid a change`);
        break;
      }
      default:
        throw new Error(`Unknown decision ${decision}`);
    }
    const saved = await savePO(issueKey, next, { settings: env.st, supplier: await getSupplier(po.supplierKey) });
    return saved;
  });
}

/** "Add a reply received elsewhere": the buyer pastes what the supplier said by phone, text or email. */
export async function addElsewhereReply(issueKey, { text, how, user, as = 'user' }) {
  const po = await loadPO(issueKey);
  if (!po) throw new Error('Not an Arrivals PO');
  const note = await addComment(issueKey, T.elsewhereNote({ text, how, contactName: po.contact?.name || po.supplierName, addedBy: user?.displayName }), { internal: true, as, marker: { kind: 'elsewhere' } });
  return handleSupplierText(issueKey, { text, source: { type: how || 'phone', commentId: note?.id || null, name: po.contact?.name || po.supplierName, addedBy: user?.displayName } });
}

export const describeNextCheck = (po) => (po?.agent?.nextCheck ? `Next check ${fmt(po.agent.nextCheck)}` : '');
