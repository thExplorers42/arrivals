// Setting up Arrivals: a JSM service project (new sample project, or an existing one), the
// "Delivery follow-up" request type, suppliers as JSM organizations + customers, and POs as requests.
// Every step is idempotent, so the setup page can run it in small steps and re-run safely.
import { route } from '@forge/api';
import { JiraError, addComment, assign, moveTo, rest, search, setReporter } from './jira.js';
import { getSettings, getSupplier, listSuppliers, saveSettings, savePO, saveSupplier, today } from './store.js';
import { SAMPLE_SUPPLIERS, realHistory, samplePOs, sampleSlips } from './sample.js';
import { addDays, addWorkdays, fmt, todayIn } from './core/dates.js';
import { addLog } from './core/apply.js';
import { sampleStatus } from './core/rules.js';
import * as T from './core/templates.js';

export const REQUEST_TYPE_NAME = 'Delivery follow-up';
const TEMPLATE = 'com.atlassian.servicedesk:simplified-external-service-desk';

export async function listServiceDesks() {
  const { data } = await rest(route`/rest/servicedeskapi/servicedesk?limit=100`, { label: 'service desks' });
  return (data?.values || []).map((s) => ({ id: s.id, projectId: s.projectId, projectKey: s.projectKey, projectName: s.projectName }));
}

export const findServiceDesk = async (projectKey) => (await listServiceDesks()).find((s) => s.projectKey === projectKey) || null;

/** Creates the JSM project (customer service template) unless it exists. as: 'user' or an accountId. */
/** The field errors in a Jira REST error ("create project 400: {...}"), e.g. { projectName: 'A project with that name already exists.' }. */
export function jiraErrors(e) {
  const m = String(e?.message || '').match(/\{[\s\S]*\}$/);
  try { return (m && JSON.parse(m[0]).errors) || {}; } catch { return {}; }
}

export async function ensureProject({ key, name, leadAccountId, as = 'user' }) {
  const existing = await findServiceDesk(key);
  if (existing) return { ...existing, created: false };
  const create = (projectName) => rest(route`/rest/api/3/project`, {
    method: 'POST', as, label: 'create project',
    body: {
      key, name: projectName, leadAccountId, projectTypeKey: 'service_desk', projectTemplateKey: TEMPLATE, assigneeType: 'UNASSIGNED',
      description: 'Purchase orders tracked by Arrivals: one request per PO, the supplier as the customer.',
    },
  });
  let data;
  try {
    ({ data } = await create(name));
  } catch (e) {
    const why = jiraErrors(e);
    // Project names are unique too: a second sample project gets its key in its name.
    if (why.projectName) ({ data } = await create(`${name} (${key})`));
    else if (why.projectKey) throw new Error(`Jira won't create a project with the key ${key}: ${why.projectKey}`);
    else throw e;
  }
  for (let i = 0; i < 10; i++) {
    const sd = await findServiceDesk(key);
    if (sd) return { ...sd, created: true, projectId: String(data?.id || sd.projectId) };
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Project ${key} was created, but its service desk is not ready yet. Try again in a minute.`);
}

const TEAM_ROLE = 'Service Desk Team';

async function teamRoleId(projectKey, as = 'app') {
  const { data } = await rest(route`/rest/api/3/project/${projectKey}/role`, { as, label: 'project roles' });
  const url = data?.[TEAM_ROLE];
  return url ? String(url).split('/').pop() : null;
}

/**
 * Does the calling person have JSM's agent permission ("Service project agent") in this project? It covers team
 * members added one by one and those added through a group. Throws if Jira doesn't report the permission.
 */
export async function hasAgentPermission(projectKey, as = 'user') {
  const { data } = await rest(route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=SERVICEDESK_AGENT`, { as, label: 'agent permission' });
  const p = data?.permissions?.SERVICEDESK_AGENT;
  if (!p) throw new Error('Jira did not report the SERVICEDESK_AGENT permission');
  return Boolean(p.havePermission);
}

/** Is this person on the project's service team, i.e. a JSM agent there? null when the project has no such role. */
export async function isAgent(projectKey, accountId) {
  const id = await teamRoleId(projectKey);
  if (!id) return null;
  const { data } = await rest(route`/rest/api/3/project/${projectKey}/role/${id}`, { label: 'service team' });
  return (data?.actors || []).some((a) => a.actorUser?.accountId === accountId);
}

/**
 * Makes the buyer an agent of the project. JSM puts whoever creates a project in its UI on the service team; a
 * project created over REST has nobody there, and JSM's own rule "When a comment is added → update the status"
 * then treats the buyer's replies as customer comments, so requests never wait for the supplier.
 */
export async function ensureAgent(projectKey, accountId, as = 'user') {
  if (await isAgent(projectKey, accountId)) return true;
  const id = await teamRoleId(projectKey);
  if (!id) return false;
  for (const who of [as, 'app']) {
    try {
      await rest(route`/rest/api/3/project/${projectKey}/role/${id}`, { method: 'POST', as: who, body: { user: [accountId] }, label: 'add to service team' });
      return true;
    } catch (e) {
      console.log('add to service team failed', JSON.stringify({ projectKey, as: who === 'app' ? 'app' : 'user', error: String(e.message).slice(0, 200) }));
    }
  }
  return false;
}

export async function ensureRequestType(serviceDeskId, as = 'app') {
  const { data } = await rest(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype?limit=100`, { label: 'request types' });
  const types = data?.values || [];
  const mine = types.find((t) => t.name === REQUEST_TYPE_NAME);
  if (mine) return { id: mine.id, issueTypeId: mine.issueTypeId, created: false };
  const issueTypeId = (types.find((t) => /question|support|help/i.test(t.name)) || types[0])?.issueTypeId;
  try {
    const r = await rest(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype`, {
      method: 'POST', as, label: 'create request type', headers: { 'X-ExperimentalApi': 'opt-in' },
      body: { issueTypeId, name: REQUEST_TYPE_NAME, description: 'Delivery dates for one purchase order', helpText: 'Arrivals tracks this purchase order with the supplier.' },
    });
    return { id: r.data.id, issueTypeId, created: true };
  } catch (e) {
    console.log('request type create failed, using an existing type', e.message);
    const fallback = types.find((t) => /question|help/i.test(t.name)) || types[0];
    return { id: fallback.id, issueTypeId: fallback.issueTypeId, created: false, fallback: fallback.name };
  }
}

export async function ensureOrganization(name, serviceDeskId) {
  let start = 0;
  let found = null;
  for (;;) {
    const { data } = await rest(route`/rest/servicedeskapi/organization?start=${start}&limit=50`, { label: 'organizations' });
    found = (data?.values || []).find((o) => o.name === name);
    if (found || data?.isLastPage !== false) break;
    start += 50;
  }
  const org = found || (await rest(route`/rest/servicedeskapi/organization`, { method: 'POST', body: { name }, label: 'create organization' })).data;
  await rest(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/organization`, { method: 'POST', body: { organizationId: Number(org.id) }, label: 'add organization', ok: [204, 409] });
  return org.id;
}

export async function ensureCustomer({ email, displayName }, serviceDeskId, orgId) {
  let accountId;
  const r = await rest(route`/rest/servicedeskapi/customer`, { method: 'POST', body: { email, displayName }, label: 'create customer', ok: [400, 409] });
  if (r.status < 300) accountId = r.data?.accountId;
  if (!accountId) {
    const s = await rest(route`/rest/api/3/user/search?query=${email}`, { label: 'find customer' });
    accountId = (Array.isArray(s.data) ? s.data : [])[0]?.accountId;
  }
  if (!accountId) throw new Error(`Could not create or find the customer ${displayName}`);
  await rest(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/customer`, { method: 'POST', body: { accountIds: [accountId] }, label: 'add customer', ok: [204] });
  if (orgId) await rest(route`/rest/servicedeskapi/organization/${orgId}/user`, { method: 'POST', body: { accountIds: [accountId] }, label: 'add to organization', ok: [204] });
  return accountId;
}

/** Creates one PO request as the app (so the supplier gets no "request created" email). */
// The request type Arrivals creates has only a summary field on its form, so the description is
// written afterwards with an ordinary (silent) issue edit.
// (A request type whose form requires a description, such as a template type, gets it on the form too.)
export async function createRequest({ serviceDeskId, requestTypeId, summary, description }) {
  const post = (requestFieldValues) => rest(route`/rest/servicedeskapi/request`, {
    method: 'POST', label: 'create request', ok: [400],
    body: { serviceDeskId: String(serviceDeskId), requestTypeId: String(requestTypeId), requestFieldValues },
  });
  let r = await post({ summary });
  if (r.status === 400 && description && /required field/i.test(JSON.stringify(r.data))) r = await post({ summary, description });
  if (r.status === 400) throw new JiraError(400, r.data, 'create request');
  const { data } = r;
  if (description) {
    const content = description.split('\n').filter((l) => l.trim()).map((l) => ({ type: 'paragraph', content: [{ type: 'text', text: l }] }));
    await rest(route`/rest/api/3/issue/${data.issueKey}?notifyUsers=false`, {
      method: 'PUT', label: 'set description', body: { fields: { description: { type: 'doc', version: 1, content } } },
    });
  }
  return data.issueKey;
}

const n = (x) => Number(x).toLocaleString('en-US');
export const poSummary = (number, supplierName) => `PO ${number} · ${supplierName}`;
export function poDescription(po, today, sample) {
  const rows = po.lines.map((l) => `Line ${l.no}: ${n(l.qty)} ${l.uom} ${l.description}, needed ${fmt(l.need, today)}${l.neededFor ? ` for ${l.neededFor}` : ''}`);
  return [
    `Purchase order ${po.number} from ${po.supplierName}${po.orderDate ? `, ordered ${fmt(po.orderDate, today)}` : ''}.`,
    '',
    ...rows,
    '',
    'Arrivals follows up this PO with the supplier. Dates, the supplier record and history are in the Arrivals panel on the right.',
    ...(sample ? ['', 'Sample data: the supplier, its contact, these lines and past promises are invented. The supplier\'s order-to-receipt history is real (BPI Challenge 2019, CC BY 4.0).'] : []),
  ].join('\n');
}

// ---------- step 1: project ----------
/** Plant closed days to start with: Christmas Day and New Year's Day, this year and next. Editable in settings. */
export function defaultHolidays(today) {
  const y = Number(today.slice(0, 4));
  return [y, y + 1].flatMap((yy) => [`${yy}-01-01`, `${yy}-12-25`]).filter((d) => d >= addDays(today, -7)).sort();
}

export async function setupProject({ key, name, user, timezone, as = 'user', sample = true, emailMode = 'example', ownEmail = null }) {
  const project = await ensureProject({ key, name, leadAccountId: user.accountId, as });
  const rt = await ensureRequestType(project.id);
  const agent = await ensureAgent(project.projectKey, user.accountId, as).catch(() => false);
  const current = (await getSettings()) || {};
  return saveSettings({
    buyerAgent: agent,
    holidays: current.holidays?.length ? current.holidays : defaultHolidays(todayIn(timezone || 'UTC')),
    projectKey: project.projectKey, projectId: String(project.projectId), projectName: project.projectName || name,
    serviceDeskId: String(project.id), requestTypeId: String(rt.id), requestTypeFallback: rt.fallback || null,
    buyer: { accountId: user.accountId, name: user.displayName }, timezone: timezone || 'UTC',
    sample, emailMode, ownEmail: emailMode === 'mine' ? ownEmail : null, sendAs: 'buyer', readBack: true,
    model: 'claude-sonnet-5-5', setupStartedAt: new Date().toISOString(),
  });
}

const contactEmail = (sup, st) => {
  if (st.emailMode === 'mine' && st.ownEmail && st.ownEmail.includes('@')) {
    const [local, domain] = st.ownEmail.split('@');
    return `${local}+arrivals-${sup.slug}@${domain}`;
  }
  return `${sup.contact.toLowerCase().replace(/[^a-z]+/g, '.')}@${sup.slug}.example.com`;
};

// ---------- step 2: suppliers (organizations, contacts, real history) ----------
export async function setupSuppliers() {
  const st = await getSettings();
  const t = today(st);
  const out = [];
  for (const sup of SAMPLE_SUPPLIERS) {
    const existing = await getSupplier(sup.key);
    if (existing?.contacts?.length && existing.serviceDeskId === st.serviceDeskId) { out.push(existing); continue; }
    const orgId = await ensureOrganization(sup.name, st.serviceDeskId);
    const accountId = await ensureCustomer({ email: contactEmail(sup, st), displayName: sup.contact }, st.serviceDeskId, orgId);
    const real = realHistory(sup.key, t);
    out.push(await saveSupplier({
      key: sup.key, name: sup.name, what: sup.what, orgId: String(orgId), serviceDeskId: st.serviceDeskId,
      contacts: [{ accountId, name: sup.contact }], transitDays: sup.transitDays, locale: sup.locale,
      bpiVendor: real.bpiVendor, category: real.category, sample: true,
      history: { leads: real.leads, slips: sampleSlips(sup, t) },
    }));
  }
  return out.map((s) => ({ key: s.key, name: s.name, lead: s.stats.lead, slip: s.stats.slip }));
}

// ---------- step 3: sample POs (in batches, so each call stays short) ----------
export async function setupPOs({ from = 0, count = 4 } = {}) {
  const st = await getSettings();
  const t = today(st);
  const all = samplePOs(t, st.holidays || []);
  const created = [];
  for (const def of all.slice(from, from + count)) {
    const sup = await getSupplier(def.supplierKey);
    const contact = sup.contacts[0];
    const po = { number: def.number, supplierKey: def.supplierKey, supplierName: sup.name, orderDate: def.orderDate, lines: def.lines };
    const existing = (await rest(route`/rest/api/3/search/jql`, {
      method: 'POST', label: 'find PO', body: { jql: `project = "${st.projectKey}" AND arrivalsPO = "${def.number}"`, fields: ['summary'], maxResults: 1 },
    })).data?.issues?.[0];
    if (existing) { created.push(existing.key); continue; }
    const key = await createRequest({ serviceDeskId: st.serviceDeskId, requestTypeId: st.requestTypeId, summary: poSummary(def.number, sup.name), description: poDescription(po, t, true) });
    const s = def.state || {};
    const lines = def.lines.map((l) => ({
      ...l, received: l.received || 0, receipts: l.received ? [{ date: s.received, qty: l.received, by: 'Sample data' }] : [],
      plan: (s.plan?.[l.no] || []).map((p) => ({ qty: p.qty ?? null, kind: p.kind, date: p.date || null, window: p.window || null, tracking: p.tracking || null, quote: p.quote || null, at: s.reply || t, source: { type: 'email', by: contact.name, sample: true } })),
    }));
    let rec = {
      v: 1, po: def.number, number: def.number, supplierKey: def.supplierKey, supplierName: sup.name, orderDate: def.orderDate,
      buyer: st.buyer, contact: { accountId: contact.accountId, name: contact.name }, sample: true, hero: Boolean(def.hero), lines,
      agent: {
        mode: 'auto', askKind: s.asked ? 'dates' : null, lastAsked: s.lastAsked || s.asked || null, lastReply: s.reply || null,
        nudges: s.nudges || 0, followUps: s.followUps || 0, contactedAt: s.asked || null, lastEmail: s.lastAsked || s.asked || null,
      },
      log: [],
    };
    for (const l of lines) {
      const firstDated = l.plan.find((p) => p.date || p.window);
      if (firstDated) l.firstPromise = { dock: addWorkdays(firstDated.date || firstDated.window.to, firstDated.kind === 'dock' ? 0 : sup.transitDays, st.holidays || []), at: s.reply || t };
    }
    if (s.asked) rec = addLog(rec, { at: new Date().toISOString(), day: s.asked, kind: 'email', by: 'Arrivals', text: `Asked ${sup.name} for dates (sample history)` });
    if (s.reply) rec = addLog(rec, { at: new Date().toISOString(), day: s.reply, kind: 'statement', by: contact.name, source: 'email', text: `Reply recorded (sample history)` });
    if (s.asked) await setReporter(key, contact.accountId);
    if (s.asked || s.reply) {
      const quotes = lines.flatMap((l) => l.plan.map((p) => p.quote)).filter(Boolean);
      await addComment(key, T.agentNote(`Sample data: this PO starts part-way through. Arrivals asked ${sup.name} on ${fmt(s.asked, t)}${s.reply ? `, and ${contact.name} replied on ${fmt(s.reply, t)}${quotes.length ? `: "${quotes.join('" … "')}"` : ''}` : ', with no reply yet'}.`), { internal: true, marker: { kind: 'sample' } });
    }
    if (s.handed) {
      await assign(key, st.buyer.accountId).catch(() => null);
      await addComment(key, T.handOffNote({ reason: s.handed, quote: lines.flatMap((l) => l.plan.map((p) => p.quote)).filter(Boolean).at(-1), supplierName: sup.name, late: Boolean(s.late) }), { internal: true, marker: { kind: 'handOff' } });
      rec.agent = { ...rec.agent, needsYou: true, reason: s.handed, handedFor: `sample:${def.number}`, handedAt: t };
    }
    // Leave each request in the JSM status the live flow would have: waiting for the supplier after an unanswered
    // question, resolved once everything arrived. In service projects only agents can move requests, so the buyer first.
    const status = sampleStatus(s, lines);
    if (status === 'waitingForSupplier') await moveTo(key, ['Waiting for customer'], [st.buyer.accountId, 'app']);
    if (status === 'resolved') {
      await moveTo(key, ['Resolved', 'Done', 'Closed'], [st.buyer.accountId, 'app']);
      rec.agent = { ...rec.agent, doneAt: s.received || t };
      rec = addLog(rec, { at: new Date().toISOString(), day: s.received || t, kind: 'done', by: 'Arrivals', text: 'All lines received (sample history)' });
    }
    await savePO(key, rec, { settings: st, supplier: sup });
    created.push(key);
  }
  const done = from + count >= all.length;
  if (done) await saveSettings({ setupDone: true, setupFinishedAt: new Date().toISOString() });
  return { created, next: done ? null : from + count, total: all.length };
}

// ---------- start the sample again (deletes only the sample requests Arrivals created) ----------
export async function resetSample({ as = 'user' } = {}) {
  const st = await getSettings();
  if (!st.projectKey) return { deleted: [] };
  // Projects set up by earlier builds may not have the buyer on the service team yet.
  if (st.buyer?.accountId) await saveSettings({ buyerAgent: await ensureAgent(st.projectKey, st.buyer.accountId, as).catch(() => false) });
  const found = await search(`project = "${st.projectKey}" AND arrivalsPO IS NOT EMPTY`, ['summary'], { max: 200, properties: ['arrivals'] });
  const deleted = [];
  for (const issue of found.filter((i) => i.properties?.arrivals?.sample === true)) {
    await rest(route`/rest/api/3/issue/${issue.key}`, { method: 'DELETE', label: 'delete sample request' });
    deleted.push(issue.key);
  }
  // The sample suppliers' records go back to their starting history (real BPI receipts + sample promises),
  // so whatever Arrivals learned from receipts during a demo is forgotten.
  const t = today(st);
  const cleaned = [];
  for (const sup of SAMPLE_SUPPLIERS) {
    const rec = await getSupplier(sup.key);
    if (!rec) continue;
    const real = realHistory(sup.key, t);
    await saveSupplier({ ...rec, history: { leads: real.leads, slips: sampleSlips(sup, t) } });
    cleaned.push(sup.key);
  }
  // Suppliers added by a sample open-PO report are forgotten too, so the next run meets them as new.
  const { kvs } = await import('@forge/kvs');
  for (const rec of await listSuppliers()) {
    if (rec.sample && rec.source === 'report' && !SAMPLE_SUPPLIERS.some((x) => x.key === rec.key)) { await kvs.delete(`supplier:${rec.key}`); cleaned.push(rec.key); }
  }
  await saveSettings({ setupDone: false, setupFinishedAt: null });
  return { deleted, cleaned };
}
