// Screen payloads for the local preview, made from the seeded orders with the app's own code (core rules, view.js),
// so previews need no site, no sign-in and no captured data.
import { SAMPLE_SUPPLIERS, realHistory, samplePOs, sampleSlips } from '../app/src/sample.js';
import { assessPO } from '../app/src/core/plan.js';
import { decide, DEFAULT_POLICY } from '../app/src/core/rules.js';
import { isReliable, leadStats, slipStats } from '../app/src/core/stats.js';
import { fmt } from '../app/src/core/dates.js';
import { panelView, queueRows } from '../app/src/view.js';

export function fixtures(today = '2026-12-21') {
  const holidays = ['2026-12-25', '2027-01-01'];
  const buyer = { accountId: 'u1', name: 'Alex Morgan' };
  const suppliers = SAMPLE_SUPPLIERS.map((s) => {
    const lead = leadStats(realHistory(s.key, today).leads); const slip = slipStats(sampleSlips(s, today));
    return { key: s.key, name: s.name, what: s.what, contact: s.contact, transitDays: s.transitDays, stats: { lead, slip, reliable: isReliable(slip) } };
  });
  const ctx = (s) => ({ key: s.key, name: s.name, transitDays: s.transitDays, lead: s.stats.lead, slip: s.stats.slip, reliable: s.stats.reliable });
  const settings = { policy: DEFAULT_POLICY, sendAs: 'buyer', buyer };
  const issues = samplePOs(today, holidays).map((d, i) => {
    const s = d.state || {}; const sup = suppliers.find((x) => x.key === d.supplierKey);
    const lines = d.lines.map((l) => ({
      ...l, received: l.received || 0, receipts: l.received ? [{ date: s.received, qty: l.received }] : [],
      plan: (s.plan?.[l.no] || []).map((p) => ({ qty: p.qty ?? null, kind: p.kind, date: p.date || null, window: p.window || null, tracking: p.tracking || null, quote: p.quote || null, at: s.reply || today, source: { type: 'email', by: sup.contact } })),
    }));
    const log = [];
    if (s.asked) log.push({ id: 'a', day: s.asked, kind: 'email', by: 'Arrivals', text: `Asked ${sup.name} for dates` });
    if (s.reply) log.push({ id: 'b', day: s.reply, kind: 'statement', by: sup.contact, text: 'Reply recorded' });
    const po = {
      number: d.number, supplierKey: d.supplierKey, supplierName: sup.name, orderDate: d.orderDate, buyer, contact: { name: sup.contact }, sample: true, hero: d.hero, lines, log,
      agent: { mode: 'auto', lastAsked: s.lastAsked || s.asked || null, lastReply: s.reply || null, nudges: s.nudges || 0, ...(s.handed ? { needsYou: true, reason: s.handed } : {}) },
    };
    return { key: `SDL-${116 + i}`, properties: { arrivals: po }, fields: {} };
  });
  const assess = (po, sup) => assessPO(po, { today, holidays, supplier: ctx(sup) });
  const panels = Object.fromEntries(issues.map((i) => {
    const sup = suppliers.find((s) => s.key === i.properties.arrivals.supplierKey);
    const po = assess(i.properties.arrivals, sup);
    const next = decide(po, { today, holidays, policy: DEFAULT_POLICY, supplier: ctx(sup) });
    return [po.number, { ...panelView(po, { settings, supplier: ctx(sup), today, next, viewer: 'u1' }), tour: false }];
  }));
  const admin = {
    settings: { setupDone: true, sample: true, projectKey: 'SDL', projectName: 'Supplier deliveries', buyer, sendAs: 'buyer', readBack: true, workHours: [8, 17], timezone: 'America/New_York', policy: DEFAULT_POLICY },
    user: { accountId: 'u1', displayName: 'Alex Morgan' }, desks: [{ projectKey: 'SDL', projectName: 'Supplier deliveries' }], buyerAgent: true, tour: false,
    suppliers: suppliers.map((s) => ({ key: s.key, name: s.name, what: s.what, transitDays: s.transitDays, lead: s.stats.lead, slip: s.stats.slip, reliable: s.stats.reliable })),
  };
  const hero = issues.find((i) => i.properties.arrivals.hero).properties.arrivals.number;
  return {
    panels, admin, hero, queue: { setup: true, sample: true, tour: false, ...queueRows(issues, { suppliers, today, assess }) },
    draft: { text: `Hi Tim,\n\nCan you ship the last 4,000 kg so it arrives by ${fmt('2026-12-28', today)}?\n\nThanks,\nAlex Morgan` },
  };
}
