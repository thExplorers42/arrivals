import Resolver from '@forge/resolver';
import { Queue } from '@forge/events';
import { adfToText, myself, search } from './jira.js';
import { getSettings, getSupplier, loadPO, markTourSeen, reassess, saveSettings, today, tourPending } from './store.js';
import { addElsewhereReply, buyerDecision, buyerTookOver, handleSupplierText, runAgent } from './agent.js';
import { resetSample, setupPOs, setupProject, setupSuppliers } from './setup.js';
import { contextLabel, lozenge } from './view.js';
import { adminPayload, expeditePayload, panelPayload, queuePayload } from './payloads.js';
import { applyImport, decodeUpload, previewImport, sampleReport } from './importer.js';
import { hourIn, isWorkday } from './core/dates.js';
import * as A from './actions.js';

export { probe } from './probe.js';
export { evalCase, devRun } from './dev.js';
// One log line per Rovo or MCP call, naming the caller by context keys only (no inputs, no personal data).
// The development trigger calls actions.js directly, so these lines come only from real clients.
const called = (name, fn) => async (payload, context) => {
  const keys = Object.keys(payload?.context || {});
  const rovo = Boolean(payload?.context?.agentId);
  console.log(`called ${name} via ${rovo ? 'Rovo agent' : 'MCP or another client'} (context keys: ${keys.join(',') || 'none'})`);
  return fn(payload, context, { via: rovo ? 'rovo' : 'mcp' });
};
export const lateLines = called('late-lines', A.lateLines);
export const poStatus = called('po-status', A.poStatus);
export const supplierRecord = called('supplier-record', A.supplierRecord);
export const checkPromise = called('check-promise', A.checkPromise);
export const arriving = called('arriving', A.arriving);
export const logSupplierUpdate = called('log-supplier-update', A.logSupplierUpdate);
export const askSupplierNow = called('ask-supplier-now', A.askSupplierNow);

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

/** Collapsed Arrivals panel: the answer without opening it. */
export const contextProps = async (payload) => {
  const po = await loadPO(payload?.extension?.issue?.key).catch(() => null);
  if (!po) return {};
  const [st, sup] = await Promise.all([getSettings(), getSupplier(po.supplierKey)]);
  const fresh = reassess(po, st, sup);
  return { label: contextLabel(fresh, today(st)), status: { type: 'lozenge', value: lozenge(fresh) } };
};

// ---------- UI resolvers ----------
const resolver = new Resolver();
const issueKeyOf = (context) => context?.extension?.issue?.key;
const me = async () => {
  const u = await myself('user');
  return { accountId: u.accountId, displayName: u.displayName, timeZone: u.timeZone, emailAddress: u.emailAddress || null };
};


/** A screen's payload plus whether to open its first-run tour. */
const withTour = async (screen, context, load) => {
  const [data, tour] = await Promise.all([load, tourPending(context?.accountId, screen)]);
  return { ...data, tour };
};
resolver.define('tour.seen', async ({ payload, context }) => ({ ok: await markTourSeen(context?.accountId, payload?.screen) }));

resolver.define('panel.load', async ({ context }) => withTour('panel', context, panelPayload(issueKeyOf(context), context?.accountId)));

resolver.define('panel.askNow', async ({ context }) => {
  const asker = await A.mayWriteToSupplier(await getSettings(), 'user');
  if (asker.error) return { ...(await panelPayload(issueKeyOf(context), context?.accountId)), message: asker.error };
  const r = await runAgent(issueKeyOf(context), { trigger: 'askNow', by: { accountId: asker.who.accountId, name: asker.who.displayName } });
  return { ...(await panelPayload(issueKeyOf(context), context?.accountId)), message: r.reason };
});

resolver.define('panel.decide', async ({ payload, context }) => {
  const user = await me();
  await buyerDecision(issueKeyOf(context), payload.decision, { user, ...payload });
  return panelPayload(issueKeyOf(context), context?.accountId);
});

resolver.define('panel.elsewhere', async ({ payload, context }) => {
  const user = await me();
  const r = await addElsewhereReply(issueKeyOf(context), { text: payload.text, how: payload.how, user });
  return { ...(await panelPayload(issueKeyOf(context), context?.accountId)), reading: { step: r.step, reason: r.reason, changes: r.changes, needsHuman: r.needsHuman, reasons: r.reasons } };
});

resolver.define('panel.expediteDraft', async ({ payload, context }) => expeditePayload(issueKeyOf(context), payload?.lineNo, await me()));

resolver.define('queue.load', async ({ context }) => withTour('list', context, queuePayload({ as: 'user', projectKey: context?.extension?.project?.key || null, location: context?.extension?.location || null })));

resolver.define('admin.load', async ({ context }) => withTour('setup', context, adminPayload(await me())));

resolver.define('import.preview', async ({ payload }) => previewImport({ text: String(payload?.text || ''), dateOrder: payload?.dateOrder || undefined, sample: Boolean(payload?.sample), user: await me() }));
resolver.define('import.sample', async () => sampleReport());
resolver.define('import.decodeFile', async ({ payload }) => ({ text: decodeUpload(payload?.data) }));
resolver.define('import.apply', async ({ payload }) => applyImport({ id: payload?.id, from: Number(payload?.from) || 0, receiveMissing: Boolean(payload?.receiveMissing), user: await me() }));

resolver.define('admin.setupProject', async ({ payload }) => {
  const user = await me();
  return setupProject({ key: payload.key, name: payload.name, user, timezone: user.timeZone, as: 'user', emailMode: payload.emailMode, ownEmail: payload.ownEmail || user.emailAddress });
});
resolver.define('admin.useProject', async ({ payload }) => {
  // Real use: an existing service project, no sample data. POs come in from the open-PO report.
  const user = await me();
  await setupProject({ key: payload.key, name: payload.name, user, timezone: user.timeZone, as: 'user', sample: false, emailMode: 'real' });
  return saveSettings({ setupDone: true, setupFinishedAt: new Date().toISOString() });
});
resolver.define('admin.resetSample', async () => {
  const st = await getSettings();
  if (!st?.sample) throw new Error('Only the sample project can be started again.');
  return resetSample();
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
