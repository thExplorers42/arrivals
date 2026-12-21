import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addWorkdays, workdaysBetween, rollForward, fmt, todayIn, weekdayName } from '../src/core/dates.js';
import { leadStats, slipStats, isReliable, quantile } from '../src/core/stats.js';
import { assessPO, assessLine, dockOf, expectPart } from '../src/core/plan.js';
import { validateExtraction, quoteFound, checkDateWords, dayFactsIn, isoWeekMonday, buildUserPrompt, isBareWeekday } from '../src/core/extract.js';
import { applyStatements, receive, undo } from '../src/core/apply.js';
import { decide, afterReply, handOffQuote, handOffResolved, sampleStatus } from '../src/core/rules.js';
import * as T from '../src/core/templates.js';

const HOLLIS = { name: 'Hollis Can Co.', transitDays: 2, lead: { n: 1308, p20: 22.0, p50: 34.6, p80: 45.1 }, slip: { n: 9, late: 6, keptRate: 0.33, median: 3, p20: 0, p80: 5, medianLate: 3.5 } };
const PO = () => ({
  number: '4500018342', orderDate: '2026-12-02', supplierName: 'Hollis Can Co.',
  lines: [{ no: '10', description: '5 L open-top tin, lacquered', qty: 4000, uom: 'pcs', need: '2027-01-14', received: 0, plan: [] }],
  agent: { mode: 'auto' },
});
const today = '2027-01-04'; // Monday

test('dates: working days, formatting, time zones', () => {
  assert.equal(addWorkdays('2027-01-08', 2), '2027-01-12');
  assert.equal(addWorkdays('2027-01-12', -2), '2027-01-08');
  assert.equal(workdaysBetween('2027-01-04', '2027-01-08'), 4);
  assert.equal(workdaysBetween('2027-01-08', '2027-01-04'), -4);
  assert.equal(rollForward('2027-01-09'), '2027-01-11');
  assert.equal(fmt('2027-01-09'), 'Sat 9 Jan');
  assert.equal(fmt('2027-01-09', '2026-12-21'), 'Sat 9 Jan', 'next month needs no year');
  assert.equal(fmt('2027-09-09', '2026-12-21'), 'Thu 9 Sep 2027', 'far dates keep the year');
  assert.equal(todayIn('America/New_York', new Date('2026-12-21T03:00:00Z')), '2026-12-20');
  assert.equal(weekdayName('2027-01-08'), 'Fri');
});

test('stats: quantiles match pandas linear interpolation', () => {
  assert.equal(quantile([1, 2, 3, 4, 5], 0.2), 1.8);
  const s = leadStats([1, 2, 3, 4, 5].map((d) => ({ days: d })));
  assert.deepEqual(s, { n: 5, p20: 1.8, p50: 3, p80: 4.2 });
  const sl = slipStats([{ promised: '2027-01-04', received: '2027-01-07' }, { promised: '2027-01-04', received: '2027-01-04' }, { promised: '2027-01-04', received: '2027-01-06' }]);
  assert.equal(sl.n, 3); assert.equal(sl.late, 2); assert.equal(sl.median, 2);
  assert.equal(isReliable(sl), false);
  assert.equal(isReliable({ n: 2, median: 9, keptRate: 0 }), true, 'too few promises to judge');
});

test('plan: promise + transit + supplier record gives the expected date and risk', () => {
  const po = PO();
  po.lines[0].plan = [{ qty: null, kind: 'ship', date: '2027-01-08', quote: 'ships fri' }];
  const a = assessPO(po, { today, supplier: HOLLIS });
  const l = a.lines[0];
  assert.equal(dockOf(po.lines[0].plan[0], { transitDays: 2 }).dock, '2027-01-12');
  assert.equal(l.expected.date, '2027-01-15');
  assert.equal(l.risk, 'late');
  assert.equal(l.daysLate, 1);
  assert.match(l.parts[0].why, /At the median their promises run 3 days late \(6 of the last 9 were late\), so expect /);
  assert.equal(a.summary.risk, 'late');
  assert.deepEqual(a.needs, ['2027-01-14']);
});

test('plan: the forecast says which closed day it moved past', () => {
  const po = PO();
  po.lines[0].plan = [{ qty: null, kind: 'ship', date: '2027-01-05', quote: 'ships tue' }];
  const a = assessPO(po, { today, supplier: HOLLIS });
  // Ships Tue 5 Jan, at the dock Thu 7 Jan, plus their 3-day median slip is Sun 10 Jan, so Mon 11 Jan.
  assert.equal(a.lines[0].expected.date, '2027-01-11');
  assert.match(a.lines[0].parts[0].why, /so expect Mon 11 Jan \(the dock is closed Sun 10 Jan\)\.$/);
});

test('plan: no date yet falls back to order history', () => {
  const a = assessPO(PO(), { today: '2026-12-21', supplier: HOLLIS });
  const l = a.lines[0];
  assert.equal(l.state, 'awaiting');
  assert.equal(l.expected.date, '2027-01-06'); // 2 Dec + 35 days
  assert.equal(l.expected.basis, 'history');
  assert.equal(l.risk, 'atRisk'); // p80 (45 days) lands after the need date
  assert.match(l.parts[0].why, /usually arrive 35 days after ordering \(most in 22–45 days, from the last 1,308\)/);
});

test('plan: split delivery and implicit undated remainder', () => {
  const po = PO();
  po.lines[0].plan = [{ qty: 2000, kind: 'ship', date: '2027-01-08' }];
  const l = assessLine(po.lines[0], po, { today, supplier: { ...HOLLIS, slip: { n: 0 } } });
  assert.equal(l.parts.length, 2);
  assert.equal(l.parts[1].implicit, true);
  assert.equal(l.state, 'noDate');
});

const HERO = 'we can ship 2000 tins fri, rest the week after – waiting on coil';
const heroInput = () => ({ today, locale: 'en-GB', po: PO(), text: HERO });

test('extract: hero reply becomes two dated parts', () => {
  const raw = {
    statements: [
      { lines: ['10'], qty: 2000, kind: 'ship', date: '2027-01-08', date_words: 'fri', quote: 'we can ship 2000 tins fri' },
      { lines: ['10'], kind: 'ship', window_from: '2027-01-11', window_to: '2027-01-15', date_words: 'the week after', quote: 'rest the week after - waiting on coil' },
    ],
    needs_human: false, no_new_info: false,
  };
  const v = validateExtraction(raw, heroInput());
  assert.equal(v.needsHuman, false, v.reasons.join());
  assert.deepEqual(v.lines['10'].parts.map((p) => [p.qty, p.kind, p.date, p.window?.from]), [[2000, 'ship', '2027-01-08', undefined], [2000, 'ship', null, '2027-01-11']]);
});

test('extract: code checks drop wrong weekdays, invented quotes and impossible quantities', () => {
  const base = { needs_human: false, no_new_info: false };
  let v = validateExtraction({ ...base, statements: [{ lines: ['10'], kind: 'ship', date: '2027-01-07', date_words: 'fri', quote: 'we can ship 2000 tins fri' }] }, heroInput());
  assert.equal(v.needsHuman, true); assert.match(v.reasons.join(), /names a friday/i);
  v = validateExtraction({ ...base, statements: [{ lines: ['10'], kind: 'ship', date: '2027-01-08', date_words: 'fri', quote: 'shipping all 4000 friday' }] }, heroInput());
  assert.equal(v.needsHuman, true); assert.match(v.reasons.join(), /quote is not in the email/);
  v = validateExtraction({ ...base, statements: [{ lines: ['10'], qty: 5000, kind: 'ship', date: '2027-01-08', date_words: 'fri', quote: 'we can ship 2000 tins fri' }] }, heroInput());
  assert.equal(v.needsHuman, true);
  v = validateExtraction({ ...base, statements: [{ lines: ['30'], kind: 'ship', date: '2027-01-08', date_words: 'fri', quote: 'we can ship 2000 tins fri' }] }, heroInput());
  assert.match(v.reasons.join(), /not an open line/);
});

test('extract: date words in several languages and formats', () => {
  assert.equal(checkDateWords('2027-01-08', 'Freitag', 'de-DE'), null);
  assert.ok(checkDateWords('2027-01-07', 'viernes', 'es-ES'));
  assert.equal(checkDateWords('2027-01-09', '1/9', 'en-US'), null);
  assert.ok(checkDateWords('2027-01-09', '1/9', 'en-GB'));
  assert.equal(checkDateWords('2027-01-12', 'the 12th', 'en-GB'), null);
  assert.equal(checkDateWords('2027-01-12', '12. Januar', 'de-DE'), null);
  assert.ok(checkDateWords('2027-01-13', 'Jan 12', 'en-US'));
  assert.deepEqual(dayFactsIn('10.30 am'), []);
  assert.equal(isoWeekMonday(2027, 3), '2027-01-18');
  assert.ok(quoteFound('rest the week after – waiting on coil', HERO));
  assert.ok(quoteFound('we can ship … fri', HERO));
  assert.ok(!quoteFound('ship 3000', HERO));
});

test('extract: prompt lists open lines with requested dates', () => {
  const s = buildUserPrompt(heroInput());
  assert.match(s, /Today is Mon 2027-01-04/);
  assert.match(s, /line 10: 4,000 pcs 5 L open-top tin, lacquered, requested at our dock by Thu 2027-01-14/);
});

test('apply: statements, slips, receipts and undo', () => {
  let po = PO();
  const src = { type: 'email', name: 'Tom' };
  let r = applyStatements(po, { lines: { 10: { parts: [{ qty: null, kind: 'ship', date: '2027-01-08', quote: 'ships fri' }] } } }, { today, source: src, transitDays: 2 });
  po = r.po;
  assert.equal(po.lines[0].firstPromise.dock, '2027-01-12');
  r = applyStatements(po, { lines: { 10: { parts: [{ qty: null, kind: 'ship', date: '2027-01-15', quote: 'now the 15th' }] } } }, { today, source: src, transitDays: 2 });
  assert.equal(r.changes[0].slipped, true);
  assert.equal(r.po.lines[0].slips, 1);
  const logId = r.po.log.at(-1).id;
  const u = undo(r.po, logId);
  assert.equal(u.po.lines[0].plan[0].date, '2027-01-08');
  const rec = receive(r.po, '10', 4000, '2027-01-20', { by: 'Dana' });
  assert.equal(rec.po.lines[0].received, 4000);
  assert.deepEqual(rec.learned.lead, { order: '2026-12-02', receipt: '2027-01-20' });
  assert.deepEqual(rec.learned.slip, { promised: '2027-01-12', received: '2027-01-20' });
});

const ctx = (extra = {}) => ({ today, supplier: { name: 'Hollis Can Co.', reliable: false }, ...extra });
const assessed = (po, t = today, sup = HOLLIS) => assessPO(po, { today: t, supplier: sup });

test('rules: ask, wait, nudge, then hand to the buyer', () => {
  const po = PO();
  assert.equal(decide(assessed(po, '2026-12-21'), ctx({ today: '2026-12-21' })).action, 'ask');
  po.agent = { mode: 'auto', lastAsked: '2026-12-21', askKind: 'dates', nudges: 0 };
  assert.equal(decide(assessed(po, '2026-12-22'), ctx({ today: '2026-12-22' })).action, 'none');
  assert.equal(decide(assessed(po, '2026-12-23'), ctx({ today: '2026-12-23' })).action, 'nudge');
  po.agent.nudges = 2;
  const d = decide(assessed(po, '2026-12-23'), ctx({ today: '2026-12-23' }));
  assert.equal(d.action, 'handToBuyer'); assert.match(d.reason, /No reply from Hollis Can Co\. in 2 working days/);
  po.agent.lastEmail = '2026-12-23'; po.agent.nudges = 0;
  assert.equal(decide(assessed(po, '2026-12-23'), ctx({ today: '2026-12-23' })).action, 'none', 'one email per PO per day');
  po.agent.mode = 'buyer';
  assert.equal(decide(assessed(po, '2026-12-28'), ctx({ today: '2026-12-28' })).action, 'none');
});

test('rules: late goes to the buyer once; re-checks come earlier for unreliable suppliers', () => {
  const po = PO();
  po.agent = { mode: 'auto', lastAsked: '2026-12-21', lastReply: '2026-12-22' };
  po.lines[0].plan = [{ qty: null, kind: 'ship', date: '2027-01-08' }];
  const d = decide(assessed(po), ctx());
  assert.equal(d.action, 'handToBuyer');
  assert.match(d.reason, /expected after the need date/);
  po.agent.handedFor = d.key;
  assert.notEqual(decide(assessed(po), ctx()).action, 'handToBuyer');
  // A reliable supplier, promise well before need: re-check 3 working days before the dock date.
  const good = { ...HOLLIS, slip: { n: 0 } };
  const po2 = PO();
  po2.agent = { mode: 'auto', lastAsked: '2026-12-21', lastReply: '2026-12-22' };
  po2.lines[0].plan = [{ qty: null, kind: 'dock', date: '2027-01-12' }];
  const c2 = { today: '2027-01-06', supplier: { name: 'Hollis', reliable: true } };
  assert.equal(decide(assessPO(po2, { today: '2027-01-06', supplier: good }), c2).action, 'none');
  const c3 = { today: '2027-01-07', supplier: { name: 'Hollis', reliable: true } };
  assert.equal(decide(assessPO(po2, { today: '2027-01-07', supplier: good }), c3).action, 'recheck');
  const c4 = { today: '2027-01-04', supplier: { name: 'Hollis', reliable: false } };
  assert.equal(decide(assessPO(po2, { today: '2027-01-04', supplier: good }), c4).action, 'recheck');
});

test('rules: lateness predicted only from history is asked about first, unless the need is close', () => {
  const po = PO();
  po.lines[0].need = '2026-12-31'; // history says about 5 Jan
  const a = assessed(po, '2026-12-21');
  assert.equal(a.lines[0].risk, 'late');
  assert.equal(decide(a, ctx({ today: '2026-12-21' })).action, 'ask');
  const close = decide(assessed(po, '2026-12-28'), ctx({ today: '2026-12-28' }));
  assert.equal(close.action, 'handToBuyer');
  assert.equal(decide(assessed(po, '2026-12-21'), ctx({ today: '2026-12-21', supplier: { name: 'Brenner Minerals' } })).action, 'ask');
  po.agent = { mode: 'auto', lastAsked: '2026-12-21', askKind: 'dates' };
  assert.match(decide(assessed(po, '2026-12-22'), ctx({ today: '2026-12-22', supplier: { name: 'Brenner Minerals' } })).reason, /Brenner Minerals' reply/);
});

test('rules: a late reply goes to the buyer, and the routine follow-up still goes out', () => {
  const po = PO();
  po.lines[0].need = '2027-01-04';
  po.lines[0].plan = [{ qty: 2000, kind: 'ship', date: '2026-12-25', quote: 'we can ship 2000 tins fri' }, { qty: 2000, kind: 'ship', window: { from: '2026-12-28', to: '2027-01-01' }, quote: 'rest the week after – waiting on coil' }];
  po.lines.push({ no: '20', description: '5 L lid', qty: 4000, uom: 'pcs', need: '2027-01-04', received: 0, plan: [] });
  po.agent = { mode: 'auto', lastAsked: '2026-12-18', lastReply: '2026-12-21', followUps: 0 };
  const c = ctx({ today: '2026-12-21', holidays: ['2026-12-25', '2027-01-01'] });
  const a = assessPO(po, { today: '2026-12-21', holidays: c.holidays, supplier: HOLLIS });
  const step = afterReply({ needsHuman: false, noNewInfo: false, reasons: [] }, a, c);
  assert.equal(step.action, 'handToBuyer');
  assert.deepEqual(step.alsoSend, { action: 'followUp', lines: ['20'] });
  const msg = JSON.stringify(T.followUp({ po: a, lines: ['20'], changes: [{ no: '10', text: '2,000 pcs ships Fri 25 Dec' }], contactName: 'Tom Reyes', buyerName: 'Sam Buyer', today: '2026-12-21' }));
  assert.match(msg, /Thanks Tom, noted for PO 4500018342/);
  assert.match(msg, /Do you also have a date we can plan with for/);
  // The same reply flagged as unclear by the reader: the hand-off still leads with the lateness.
  const both = afterReply({ needsHuman: true, noNewInfo: false, reasons: ['Unclear whether "the rest" includes the lids'] }, a, c);
  assert.equal(both.action, 'handToBuyer');
  assert.match(both.reason, /^Line 10 is expected after the need date: .*\. Also: unclear whether "the rest" includes the lids$/);
  assert.equal(both.key, step.key);
  // The note quotes the words that made the line late, not the on-time half.
  assert.equal(handOffQuote(a, step.lines), 'rest the week after – waiting on coil');
});

test('rules: a lateness hand-off ends when a reply puts the lines back in time', () => {
  const po = PO();
  po.lines[0].need = '2027-01-04';
  po.lines[0].plan = [{ qty: null, kind: 'ship', window: { from: '2026-12-28', to: '2027-01-01' }, quote: 'the week after' }];
  const c = ctx({ today: '2026-12-21', holidays: ['2026-12-25', '2027-01-01'] });
  const at = (p) => assessPO(p, { today: '2026-12-21', holidays: c.holidays, supplier: HOLLIS });
  const lateStep = decide(at(po), c);
  assert.equal(lateStep.action, 'handToBuyer');
  const handed = { mode: 'auto', needsYou: true, handedFor: lateStep.key, reason: lateStep.reason };
  const clear = { needsHuman: false, noNewInfo: false, reasons: [] };
  assert.equal(handOffResolved(handed, clear, at(po)), false, 'still late: the buyer still decides');
  po.lines[0].plan = [{ qty: null, kind: 'ship', date: '2026-12-22', quote: 'ships tomorrow' }];
  assert.equal(at(po).lines[0].risk !== 'late', true);
  assert.equal(handOffResolved(handed, clear, at(po)), true);
  assert.equal(handOffResolved(handed, { ...clear, needsHuman: true, reasons: ['x'] }, at(po)), false, 'the reply needs a person');
  assert.equal(handOffResolved({ ...handed, handedAlso: true }, clear, at(po)), false, 'the hand-off also asked about the reply');
  assert.equal(handOffResolved({ ...handed, mode: 'buyer' }, clear, at(po)), false, 'the buyer took it over');
  assert.equal(handOffResolved({ ...handed, handedFor: 'reply:2026-12-21:x' }, clear, at(po)), false, 'not a lateness hand-off');
  assert.equal(afterReply({ needsHuman: true, noNewInfo: false, reasons: ['Unclear'] }, assessPO({ ...PO(), lines: [{ ...PO().lines[0], need: '2027-01-04', plan: [{ qty: null, kind: 'ship', window: { from: '2026-12-28', to: '2027-01-01' } }] }] }, { today: '2026-12-21', holidays: c.holidays, supplier: HOLLIS }), c).also, true);
});

test('rules: after a reply, read back, follow up, or hand over', () => {
  const po = PO();
  po.lines[0].plan = [{ qty: null, kind: 'dock', date: '2027-01-12' }];
  const ok = afterReply({ needsHuman: false, noNewInfo: false, reasons: [] }, assessPO(po, { today, supplier: { ...HOLLIS, slip: { n: 0 } } }), ctx());
  assert.equal(ok.action, 'readBack');
  po.lines[0].plan = [{ qty: null, kind: 'none', quote: 'waiting on coil' }];
  const f = afterReply({ needsHuman: false, noNewInfo: false, reasons: [] }, assessPO(po, { today, supplier: { ...HOLLIS, lead: { n: 0 } } }), ctx());
  assert.equal(f.action, 'followUp');
  const h = afterReply({ needsHuman: true, noNewInfo: false, reasons: ['They propose 4 L tins instead'] }, assessPO(po, { today, supplier: HOLLIS }), ctx());
  assert.equal(h.action, 'handToBuyer');
});

test('templates: fixed ADF, no raw newlines, PO and need dates present', () => {
  // The hand-off note offers only the choices that fit: a new date to accept exists only when a line is late.
  assert.match(JSON.stringify(T.handOffNote({ reason: 'Line 10 is expected after the need date', quote: 'rest the week after', supplierName: 'Hollis Can Co.', late: true })), /Hollis Can Co\. said: .*Accept the new date/);
  assert.doesNotMatch(JSON.stringify(T.handOffNote({ reason: 'No reply from Pacific Pail in 5 working days' })), /Accept the new date/);
  const po = PO();
  const d = T.ask({ po, contactName: 'Tom Reyes', buyerName: 'Dana Whitfield', today });
  const s = JSON.stringify(d);
  assert.match(s, /PO 4500018342/);
  assert.match(s, /Thu 14 Jan/);
  assert.match(s, /Sent by Arrivals for Dana Whitfield/);
  assert.ok(!/\\n/.test(s), 'ADF text nodes must not contain newlines');
  assert.match(T.expediteDraft({ po, line: { ...po.lines[0], expected: { date: '2027-01-15' } }, contactName: 'Tom', buyerName: 'Dana', today }), /Could you ship part of it earlier/);
});

test('plan: the why sentence reads naturally for every kind of promise', () => {
  const sup = { name: 'Valmont Polymers', transitDays: 2, slip: { n: 0 }, lead: { n: 0 } };
  const line = { no: '10', qty: 10, need: '2027-01-15', received: 0 };
  const ctx2 = { today: '2026-12-21', holidays: [], supplier: sup };
  assert.match(expectPart({ kind: 'dock', date: '2026-12-29' }, line, {}, ctx2).why, /^Valmont Polymers said it arrives at your dock Tue 29 Dec\./);
  assert.match(expectPart({ kind: 'ready', date: '2026-12-29' }, line, {}, ctx2).why, /^Valmont Polymers said it is ready for collection Tue 29 Dec/);
  assert.match(expectPart({ kind: 'ship', date: '2026-12-29' }, line, {}, ctx2).why, /^Valmont Polymers said it ships Tue 29 Dec: at your dock Thu 31 Dec/);
});

test('extract: a bare weekday that names today means next week', () => {
  assert.equal(isBareWeekday('Monday'), true);
  assert.equal(isBareWeekday('on Mon.'), true);
  assert.equal(isBareWeekday('this Monday'), false);
  assert.equal(isBareWeekday('today'), false);
  const po = { number: '1', lines: [{ no: '10', qty: 100, uom: 'pcs', need: '2027-01-15', received: 0 }] };
  const input = { today: '2026-12-21', po, text: 'the rest ships Monday, the samples ship today' };
  const v = validateExtraction({ statements: [{ lines: ['10'], kind: 'ship', date: '2026-12-21', date_words: 'Monday', quote: 'the rest ships Monday' }], needs_human: false, no_new_info: false }, input);
  assert.equal(v.lines['10'].parts[0].date, '2026-12-28');
  const w = validateExtraction({ statements: [{ lines: ['10'], kind: 'ship', date: '2026-12-21', date_words: 'today', quote: 'the samples ship today' }], needs_human: false, no_new_info: false }, input);
  assert.equal(w.lines['10'].parts[0].date, '2026-12-21');
});

test('extract + apply: "the rest ships Monday" replaces only the part it names', () => {
  const line = { no: '10', description: '5 L open-top tin', qty: 4000, uom: 'pcs', need: '2027-01-04', received: 0,
    plan: [{ qty: 2000, kind: 'ship', date: '2026-12-24', quote: 'we can ship 2000 tins thu' }, { qty: 2000, kind: 'ship', window: { from: '2026-12-28', to: '2027-01-01' }, quote: 'rest the week after' }] };
  const po = { number: '4500018342', lines: [line, { no: '20', description: '5 L lid', qty: 4000, uom: 'pcs', need: '2027-01-04', received: 0, plan: [] }] };
  const prompt = buildUserPrompt({ today: '2026-12-22', po, text: 'x' });
  assert.match(prompt, /current plan from earlier messages: \[10\.1\] 2,000 pcs ship Thu 2026-12-24 \("we can ship 2000 tins thu"\); \[10\.2\] 2,000 pcs ship between Mon 2026-12-28 and Fri 2027-01-01/);
  assert.doesNotMatch(prompt.split('line 20')[1], /current plan/);
  const text = 'the rest of PO 4500018342 ships Monday';
  const v = validateExtraction({ statements: [
    { lines: ['10'], qty: 2000, kind: 'ship', date: '2026-12-28', date_words: 'Monday', quote: text, replaces: ['10.2', '10.9', '20.1'] },
    { lines: ['20'], kind: 'ship', date: '2026-12-28', date_words: 'Monday', quote: text },
  ], needs_human: false, no_new_info: false }, { today: '2026-12-22', po, text });
  assert.deepEqual(v.lines['10'].parts[0].replaces, ['10.2']);
  const { po: out } = applyStatements(po, v, { today: '2026-12-22', transitDays: 2, holidays: ['2026-12-25', '2027-01-01'] });
  const l10 = out.lines[0];
  assert.deepEqual(l10.plan.map((p) => [p.qty, p.date]), [[2000, '2026-12-24'], [2000, '2026-12-28']]);
  assert.equal(l10.plan[0].quote, 'we can ship 2000 tins thu');
  assert.equal((l10.promises || []).length, 1);
  assert.deepEqual(out.lines[1].plan.map((p) => [p.qty, p.date]), [[null, '2026-12-28']]);
  // Ids whose quantities don't add up fall back to replacing the plan.
  const bad = validateExtraction({ statements: [{ lines: ['10'], qty: 3000, kind: 'ship', date: '2026-12-28', date_words: 'Monday', quote: text, replaces: ['10.2'] }], needs_human: false, no_new_info: false }, { today: '2026-12-22', po, text });
  assert.deepEqual(applyStatements(po, bad, { today: '2026-12-22' }).po.lines[0].plan.map((p) => [p.qty, p.date]), [[3000, '2026-12-28']]);
});

test('panel: the person who took a PO over sees "You", a colleague sees their name', async () => {
  const { panelView } = await import('../src/view.js');
  const po = assessPO({ ...PO(), agent: { mode: 'buyer', takenBy: 'Dana Ruiz', takenById: 'acc-dana' } }, { today, supplier: HOLLIS, holidays: [] });
  const opts = { settings: {}, supplier: HOLLIS, supplierRecord: null, today };
  assert.equal(panelView(po, { ...opts, viewer: 'acc-dana' }).handler.label, "You're handling this PO");
  assert.equal(panelView(po, { ...opts, viewer: 'acc-raj' }).handler.label, 'Dana Ruiz is handling this PO');
  assert.match(panelView(po, { ...opts, viewer: 'acc-raj' }).handler.text, /until the PO is handed back/);
  // Older records and the development trigger have no viewer or no id: keep the buyer's own wording.
  assert.equal(panelView(po, opts).handler.label, "You're handling this PO");
  assert.equal(panelView({ ...po, agent: { mode: 'buyer' } }, { ...opts, viewer: 'acc-raj' }).handler.label, "You're handling this PO");
});

test('view: lateness says working days, and the supplier record uses the same median as Expected', async () => {
  const { lozenge, supplierRecordText } = await import('../src/view.js');
  assert.equal(lozenge({ summary: { risk: 'late', daysLate: 4 }, lines: [] }).label, '4 working days late');
  assert.equal(lozenge({ summary: { risk: 'late', daysLate: 1 }, lines: [] }).label, '1 working day late');
  const rec = supplierRecordText({ ...HOLLIS, lead: { n: 200, p20: 22, p50: 36, p80: 49 } });
  assert.equal(rec.kept, 'Kept 3 of their last 9 promises; at the median their promises run 3 days late');
  assert.equal(rec.usual, 'Usually delivers 36 days after the order (most in 22–49 days, last 200 orders)');
  // A supplier whose median promise is on time gets no "late" clause.
  assert.equal(supplierRecordText({ slip: { n: 5, late: 1, median: 0, medianLate: 2 } }).kept, 'Kept 4 of their last 5 promises');
});

test('sample: each sample request starts in the JSM status the live flow would have left', () => {
  const line = (qty, received = 0) => ({ no: '10', qty, received });
  // The hero: asked yesterday, no reply yet.
  assert.equal(sampleStatus({ asked: '2026-12-18' }, [line(4000)]), 'waitingForSupplier');
  // No reply after two reminders, handed to the buyer: the supplier still owes the answer.
  assert.equal(sampleStatus({ asked: '2026-12-14', nudges: 2, handed: 'No reply' }, [line(960)]), 'waitingForSupplier');
  // Replied, then a follow-up question went out the day after.
  assert.equal(sampleStatus({ asked: '2026-12-16', reply: '2026-12-17', followUps: 1, lastAsked: '2026-12-18' }, [line(22000)]), 'waitingForSupplier');
  // Replied and nothing asked since: with the team. Never asked: with the team.
  assert.equal(sampleStatus({ asked: '2026-12-17', reply: '2026-12-18' }, [line(12000)]), null);
  assert.equal(sampleStatus({}, [line(4)]), null);
  // Everything received: resolved, whatever was asked.
  assert.equal(sampleStatus({ asked: '2026-12-03', reply: '2026-12-04', received: '2026-12-15' }, [line(6000, 6000)]), 'resolved');
  assert.equal(sampleStatus({ asked: '2026-12-03' }, [line(6000, 6000), line(10, 4)]), 'waitingForSupplier');
});
