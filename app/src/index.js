import Resolver from '@forge/resolver';
import { Queue } from '@forge/events';
import { adfToText, myself, search } from './jira.js';
import { getSettings, getSupplier, listSuppliers, loadPO, reassess, saveSettings, supplierCtx, today, usageToday } from './store.js';
import { addElsewhereReply, buyerDecision, buyerTookOver, handleSupplierText, runAgent } from './agent.js';
import { listServiceDesks, setupPOs, setupProject, setupSuppliers } from './setup.js';
import { panelView, queueRows, lozenge } from './view.js';
import { expediteDraft } from './core/templates.js';
import { hourIn, isWorkday } from './core/dates.js';

export { probe } from './probe.js';
export { evalCase, devRun } from './dev.js';
export { lateLines, poStatus, supplierRecord, arriving, logSupplierUpdate, askSupplierNow } from './actions.js';

const agentQueue = new Queue({ key: 'arrivals-agent' });

// ---------- product events ----------
/** A comment on a tracked PO (filtered in the manifest; Arrivals' own comments are ignored). */
export const onComment = async (event) => {
  const c = event?.comment || {};
  const issueKey = event?.issue?.key;
  if (!issueKey || event?.selfGenerated) return;
  const po = await loadPO(issueKey);
  if (!po) return;
  const author = c.author || {};
  const sup = await getSupplier(po.supplierKey);
  const supplierSide = author.accountType === 'customer'
    || author.accountId === po.contact?.accountId
    || (sup?.contacts || []).some((x) => x.accountId === author.accountId);
  console.log('comment', JSON.stringify({ issueKey, supplierSide, public: c.jsdPublic, authorType: author.accountType }));
  if (supplierSide) {
    const text = adfToText(c.body);
    if (!text.trim()) return;
    await handleSupplierText(issueKey, { text, source: { type: 'email', commentId: c.id, name: author.displayName || po.contact?.name } });
  } else if (author.accountType === 'atlassian' && c.jsdPublic) {
    await buyerTookOver(issueKey, author);
  }
};

/** Hourly: queue one agent step per open PO (weekdays, working hours in the buyer's time zone). */
export const hourly = async () => {
  const st = await getSettings();
  if (!st?.setupDone) return;
  const t = today(st);
  const hour = hourIn(st.timezone);
  const [from, to] = st.workHours || [8, 17];
  if (!isWorkday(t, st.holidays || []) || hour < from || hour >= to) {
    console.log('hourly: outside working hours', JSON.stringify({ t, hour }));
    return;
  }
  const issues = await search(`project = "${st.projectKey}" AND arrivalsRisk in (late, atRisk, unknown, onTrack) ORDER BY arrivalsNeed ASC`, ['summary'], { max: 1000 });
  for (let i = 0; i < issues.length; i += 50) {
    await agentQueue.push(issues.slice(i, i + 50).map((x) => ({ body: { issueKey: x.key, trigger: 'hourly' } })));
  }
  console.log('hourly: queued', issues.length);
};

export const agentStep = async (event) => {
  const body = event?.body || event?.call?.payload || {};
  if (!body.issueKey) return;
  try {
    const r = await runAgent(body.issueKey, { trigger: body.trigger || 'hourly' });
    console.log('agent step', JSON.stringify({ issueKey: body.issueKey, action: r.action, reason: r.reason }));
  } catch (e) {
    console.log('agent step failed', JSON.stringify({ issueKey: body.issueKey, error: String(e.message || e) }));
  }
};

/** Collapsed Delivery panel: the answer without opening it. */
export const contextProps = async (payload) => {
  const po = await loadPO(payload?.extension?.issue?.key).catch(() => null);
  if (!po) return {};
  const [st, sup] = await Promise.all([getSettings(), getSupplier(po.supplierKey)]);
  return { status: { type: 'lozenge', value: lozenge(reassess(po, st, sup)) } };
};

// ---------- UI resolvers ----------
const resolver = new Resolver();
const issueKeyOf = (context) => context?.extension?.issue?.key;
const me = async () => {
  const u = await myself('user');
  return { accountId: u.accountId, displayName: u.displayName, timeZone: u.timeZone, emailAddress: u.emailAddress || null };
};

async function panelPayload(issueKey) {
  const [po, st] = await Promise.all([loadPO(issueKey), getSettings()]);
  if (!po) return { tracked: false };
  const sup = await getSupplier(po.supplierKey);
  return panelView(reassess(po, st, sup), { settings: st, supplier: supplierCtx(sup, po.supplierName), supplierRecord: sup, today: today(st) });
}

resolver.define('panel.load', async ({ context }) => panelPayload(issueKeyOf(context)));

resolver.define('panel.askNow', async ({ context }) => {
  const r = await runAgent(issueKeyOf(context), { trigger: 'askNow' });
  return { ...(await panelPayload(issueKeyOf(context))), message: r.reason };
});

resolver.define('panel.decide', async ({ payload, context }) => {
  const user = await me();
  await buyerDecision(issueKeyOf(context), payload.decision, { user, ...payload });
  return panelPayload(issueKeyOf(context));
});

resolver.define('panel.elsewhere', async ({ payload, context }) => {
  const user = await me();
  const r = await addElsewhereReply(issueKeyOf(context), { text: payload.text, how: payload.how, user });
  return { ...(await panelPayload(issueKeyOf(context))), reading: { step: r.step, reason: r.reason, changes: r.changes, needsHuman: r.needsHuman, reasons: r.reasons } };
});

resolver.define('panel.expediteDraft', async ({ payload, context }) => {
  const [po, st, user] = await Promise.all([loadPO(issueKeyOf(context)), getSettings(), me()]);
  const line = po.lines.find((l) => String(l.no) === String(payload.lineNo)) || po.lines.find((l) => l.risk === 'late') || po.lines[0];
  return { text: expediteDraft({ po, line, contactName: po.contact?.name, buyerName: user.displayName, today: today(st) }) };
});

resolver.define('queue.load', async () => {
  const st = await getSettings();
  if (!st?.setupDone) return { setup: false };
  const issues = await search(`project = "${st.projectKey}" AND issue.property[arrivals].po IS NOT EMPTY ORDER BY arrivalsNeed ASC`, ['summary', 'assignee', 'status'], { max: 500, properties: ['arrivals'] });
  const suppliers = await listSuppliers();
  return { setup: true, ...queueRows(issues, { settings: st, suppliers, today: today(st), assess: (po, sup) => reassess(po, st, sup) }) };
});

resolver.define('admin.load', async () => {
  const [st, user] = await Promise.all([getSettings(), me()]);
  const [desks, suppliers, usage] = await Promise.all([listServiceDesks().catch(() => []), listSuppliers(), usageToday()]);
  return {
    settings: st, user, desks, usage,
    suppliers: suppliers.map((s) => ({ key: s.key, name: s.name, what: s.what, bpiVendor: s.bpiVendor, category: s.category, transitDays: s.transitDays, lead: s.stats?.lead, slip: s.stats?.slip, reliable: s.stats?.reliable, sample: s.sample })),
  };
});

resolver.define('admin.setupProject', async ({ payload }) => {
  const user = await me();
  return setupProject({ key: payload.key, name: payload.name, user, timezone: user.timeZone, as: 'user', emailMode: payload.emailMode, ownEmail: payload.ownEmail || user.emailAddress });
});
resolver.define('admin.setupSuppliers', async () => setupSuppliers());
resolver.define('admin.setupPOs', async ({ payload }) => setupPOs({ from: payload?.from || 0, count: 4 }));
resolver.define('admin.saveSettings', async ({ payload }) => {
  const allowed = ['sendAs', 'readBack', 'workHours', 'timezone', 'policy'];
  return saveSettings(Object.fromEntries(Object.entries(payload || {}).filter(([k]) => allowed.includes(k))));
});
resolver.define('admin.runNow', async () => {
  const st = await getSettings();
  const issues = await search(`project = "${st.projectKey}" AND arrivalsRisk in (late, atRisk, unknown, onTrack)`, ['summary'], { max: 1000 });
  for (let i = 0; i < issues.length; i += 50) await agentQueue.push(issues.slice(i, i + 50).map((x) => ({ body: { issueKey: x.key, trigger: 'runNow' } })));
  return { queued: issues.length };
});

export const handler = resolver.getDefinitions();
