// Who does the work, and when. The agent's rules, in plain code. Input is an *assessed* PO (assessPO).
// Arrivals always records what suppliers say; it only writes to a supplier when the PO is in auto mode
// and nobody is waiting on the buyer.
import { addWorkdays, fmt, workdaysBetween } from './dates.js';

export const DEFAULT_POLICY = {
  nudgeAfter: 2, // working days without a reply before a reminder
  maxNudges: 2, // reminders before the buyer is told
  recheckReliable: 3, // working days before the dock promise, suppliers who keep promises
  recheckUnreliable: 7, // … suppliers who don't
  handIfNeedWithin: 3, // a missed promise goes straight to the buyer if the need is this close
  maxFollowUps: 1, // follow-ups after a reply with no usable date
};

const EMAIL_ACTIONS = new Set(['ask', 'nudge', 'followUp', 'recheck', 'askShipped']);
export const isEmailAction = (a) => EMAIL_ACTIONS.has(a);

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/**
 * Decides the next step for one PO.
 * ctx: { today, holidays, policy, supplier: { name, reliable } }
 * Returns { action, reason, key?, lines?: [no], nextCheck }.
 * Actions: done | none | ask | nudge | followUp | recheck | askShipped | handToBuyer
 */
const possessive = (n) => (/s$/i.test(n) ? `${n}'` : `${n}'s`);

export function decide(po, ctx) {
  const { today, holidays = [], supplier = {} } = ctx;
  const policy = { ...DEFAULT_POLICY, ...(ctx.policy || {}) };
  const a = po.agent || {};
  const name = supplier.name || 'The supplier';
  const open = (po.lines || []).filter((l) => l.risk !== 'done');
  const next = (n) => addWorkdays(today, n, holidays);

  if (!open.length) return { action: 'done', reason: 'All lines received', nextCheck: null };
  if (a.mode === 'buyer') return { action: 'none', reason: 'You are handling this PO', nextCheck: null };
  if (a.needsYou) return { action: 'none', reason: a.reason || 'Waiting for your decision', nextCheck: null };

  const result = (r) => {
    if (isEmailAction(r.action) && a.lastEmail === today) {
      return { action: 'none', reason: `Already wrote to ${name} today; next step tomorrow`, nextCheck: next(1), deferred: r.action };
    }
    return r;
  };

  // 1. Expected after the need date: the buyer decides (expedite, accept, or handle). A line counts when
  //    the lateness rests on the supplier's own date (promise, or promise checked against its record).
  //    Lateness predicted only from order history is first put to the supplier as a question, unless
  //    the need date is too close to wait for the answer.
  const supplierLate = (l) => (l.parts || []).some((p) => p.risk === 'late' && String(p.basis).startsWith('promise'));
  const tooClose = (l) => workdaysBetween(today, l.need, holidays) <= policy.handIfNeedWithin;
  const late = open.filter((l) => l.risk === 'late' && (supplierLate(l) || tooClose(l)));
  if (late.length) {
    const key = `late:${late.map((l) => `${l.no}@${l.expected?.date}`).join(',')}`;
    if (a.handedFor !== key) {
      const l = late[0];
      return {
        action: 'handToBuyer', key, lines: late.map((x) => x.no),
        reason: `${late.length > 1 ? `${late.length} lines are` : `Line ${l.no} is`} expected after the need date: ${fmt(l.expected.date, today)} vs ${fmt(l.need, today)} (${plural(l.daysLate, 'working day')} late)`,
        nextCheck: null,
      };
    }
  }

  // 2. A promised date passed without a receipt.
  const overdue = open.flatMap((l) => (l.parts || []).filter((p) => p.overdue && p.dock && p.kind !== 'shipped').map((p) => ({ l, p })));
  if (overdue.length) {
    const { l, p } = overdue[0];
    const key = `overdue:${l.no}@${p.dock}`;
    const close = workdaysBetween(today, l.need, holidays) <= policy.handIfNeedWithin;
    if (close && a.handedFor !== key) {
      return { action: 'handToBuyer', key, lines: [l.no], reason: `Line ${l.no} was promised at your dock ${fmt(p.dock, today)} and hasn't arrived; it's needed ${fmt(l.need, today)}`, nextCheck: null };
    }
    if (a.shippedAskedFor !== key) return result({ action: 'askShipped', key, lines: [l.no], reason: `Promised ${fmt(p.dock, today)}, not received`, nextCheck: next(policy.nudgeAfter) });
  }

  // 3. Waiting for an answer to a question that needs one.
  const awaitingAnswer = a.lastAsked && (!a.lastReply || a.lastReply < a.lastAsked) && a.askKind !== 'recheck';
  if (awaitingAnswer) {
    const waited = workdaysBetween(a.lastAsked, today, holidays);
    if (waited >= policy.nudgeAfter) {
      if ((a.nudges || 0) < policy.maxNudges) return result({ action: 'nudge', reason: `No reply in ${plural(waited, 'working day')}`, nextCheck: next(policy.nudgeAfter) });
      const key = `noreply:${a.lastAsked}`;
      if (a.handedFor !== key) {
        return { action: 'handToBuyer', key, reason: `No reply from ${name} in ${plural(waited, 'working day')} (${plural(a.nudges || 0, 'reminder')} sent)`, nextCheck: null };
      }
      return { action: 'none', reason: 'Waiting for the supplier', nextCheck: null };
    }
    return { action: 'none', reason: `Waiting for ${possessive(name)} reply`, nextCheck: addWorkdays(a.lastAsked, policy.nudgeAfter, holidays) };
  }

  // 4. Lines with no date.
  const undated = open.filter((l) => l.state === 'awaiting' || l.state === 'noDate' || (l.parts || []).some((p) => p.kind === 'none'));
  if (undated.length) {
    if (!a.lastAsked) return result({ action: 'ask', lines: undated.map((l) => l.no), reason: 'Not confirmed yet', nextCheck: next(policy.nudgeAfter) });
    if ((a.followUps || 0) < policy.maxFollowUps) {
      return result({ action: 'followUp', lines: undated.map((l) => l.no), reason: 'The reply had no date for every line', nextCheck: next(policy.nudgeAfter) });
    }
    const key = `nodate:${undated.map((l) => l.no).join(',')}@${a.lastReply || ''}`;
    if (a.handedFor !== key) {
      const said = undated.flatMap((l) => (l.parts || []).filter((p) => p.quote && p.kind === 'none').map((p) => p.quote))[0];
      return { action: 'handToBuyer', key, lines: undated.map((l) => l.no), reason: `${name} still has no date for ${undated.length > 1 ? `${undated.length} lines` : `line ${undated[0].no}`}${said ? `: "${said}"` : ''}`, nextCheck: null };
    }
  }

  // 5. Re-check before the promised date (earlier for suppliers who don't keep promises).
  const lead = supplier.reliable === false ? policy.recheckUnreliable : policy.recheckReliable;
  const upcoming = open
    .flatMap((l) => (l.parts || []).filter((p) => p.dock && !p.overdue && p.kind !== 'shipped' && p.dock >= today).map((p) => ({ l, p })))
    .sort((x, y) => (x.p.dock < y.p.dock ? -1 : 1));
  if (upcoming.length) {
    const { l, p } = upcoming[0];
    const key = `recheck:${l.no}@${p.dock}`;
    const when = addWorkdays(p.dock, -lead, holidays);
    if (today >= when && a.recheckedFor !== key) {
      return result({ action: 'recheck', key, lines: [l.no], reason: `${fmt(p.dock, today)} is ${plural(workdaysBetween(today, p.dock, holidays), 'working day')} away`, nextCheck: p.dock });
    }
    return { action: 'none', reason: `Next check ${fmt(today >= when ? p.dock : when, today)}`, nextCheck: today >= when ? p.dock : when };
  }
  return { action: 'none', reason: 'Nothing to do', nextCheck: next(5) };
}

/**
 * A hand-off made only because a line was late (or a promised delivery hadn't come) is over when a reply
 * puts every open line back in time: nothing is left for the buyer to decide. A hand-off that also carried
 * a question about the reply stays with the buyer.
 */
export function handOffResolved(agent = {}, ext = {}, assessed = {}) {
  if (!agent.needsYou || agent.mode === 'buyer' || agent.handedAlso || ext.needsHuman) return false;
  if (!/^(late|overdue):/.test(String(agent.handedFor || ''))) return false;
  const open = (assessed.lines || []).filter((l) => l.risk !== 'done');
  return open.every((l) => l.risk !== 'late' && !(l.parts || []).some((p) => p.overdue && p.dock && p.kind !== 'shipped'));
}

/**
 * What to do right after a supplier reply has been read and applied.
 * ext: validateExtraction output; assessed: assessPO of the updated PO.
 */
export function afterReply(ext, assessed, ctx) {
  const a = assessed.agent || {};
  if (ext.needsHuman) {
    // Lead with lateness when the reply also made a line late: that is the decision the buyer faces.
    const late = decide({ ...assessed, agent: { ...a, lastAsked: null, needsYou: false, handedFor: a.handedFor } }, ctx);
    const said = ext.reasons[0] || 'The reply needs you';
    if (late.action === 'handToBuyer') return { ...late, also: true, reason: `${late.reason}. Also: ${said.charAt(0).toLowerCase()}${said.slice(1)}` };
    return { action: 'handToBuyer', reason: said, key: `reply:${ctx.today}:${ext.reasons.join('|')}` };
  }
  if (ext.noNewInfo) return { action: 'none', reason: 'The reply had no delivery news' };
  const d = decide({ ...assessed, agent: { ...a, lastAsked: null, needsYou: false, handedFor: a.handedFor } }, ctx);
  if (d.action === 'handToBuyer') {
    // The late date is the buyer's call, but confirming what was noted, and asking about any line
    // still without a date, is routine: Arrivals sends that in the same turn.
    const rest = decide({ ...assessed, agent: { ...a, lastAsked: null, needsYou: false, handedFor: d.key } }, ctx);
    const ask = (rest.action === 'followUp' || rest.action === 'ask') && (a.followUps || 0) < (ctx.policy?.maxFollowUps ?? DEFAULT_POLICY.maxFollowUps);
    return { ...d, alsoSend: ask ? { action: 'followUp', lines: rest.lines } : { action: 'readBack' } };
  }
  if (d.action === 'followUp' || d.action === 'ask') {
    if ((a.followUps || 0) < (ctx.policy?.maxFollowUps ?? DEFAULT_POLICY.maxFollowUps)) return { action: 'followUp', lines: d.lines, reason: 'No date for every line' };
    return { action: 'handToBuyer', reason: d.reason || 'Still no date', lines: d.lines, key: `nodate:${ctx.today}` };
  }
  return { action: 'readBack', reason: 'Dates recorded' };
}

/** The supplier's words behind a hand-off: the quote on a late part of the flagged lines, else the latest quote. */
export function handOffQuote(po, lines) {
  const flagged = (po.lines || []).filter((l) => !lines?.length || lines.includes(l.no));
  const late = flagged.flatMap((l) => (l.parts || []).filter((p) => p.risk === 'late' && p.quote).map((p) => p.quote));
  return late.at(-1) || (po.lines || []).flatMap((l) => (l.plan || []).map((p) => p.quote)).filter(Boolean).at(-1) || null;
}

/**
 * The JSM status a sample PO's made-up history would have left behind, so a new sample looks like the live flow:
 * a question the supplier hasn't answered yet waits for them, a PO received in full is resolved, and anything else
 * stays with the team (null: no move).
 */
export function sampleStatus(state = {}, lines = []) {
  if (lines.length && lines.every((l) => (l.received || 0) >= l.qty)) return 'resolved';
  if (state.asked && (!state.reply || (state.lastAsked && state.lastAsked > state.reply))) return 'waitingForSupplier';
  return null;
}
