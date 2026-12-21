// What each screen's load resolver returns. Shared by the resolvers and the development trigger, so
// captured screen data is exactly what the screens get.
import { search } from './jira.js';
import { getSettings, getSupplier, listSuppliers, loadPO, reassess, supplierCtx, today, usageToday } from './store.js';
import { isAgent, listServiceDesks } from './setup.js';
import { panelView, queueRows } from './view.js';
import { expediteDraft } from './core/templates.js';
import { decide } from './core/rules.js';

/** viewer: the account id of the person looking at the panel (null from the development trigger). */
export async function panelPayload(issueKey, viewer = null) {
  const [po, st] = await Promise.all([loadPO(issueKey), getSettings()]);
  if (!po) return { tracked: false };
  const sup = await getSupplier(po.supplierKey);
  const fresh = reassess(po, st, sup);
  const t = today(st);
  // What the agent would do next, from the same rules the hourly run uses, so the panel says it plainly.
  const next = decide(fresh, { today: t, holidays: st?.holidays || [], policy: st?.policy, supplier: supplierCtx(sup, po.supplierName) });
  return panelView(fresh, { settings: st, supplier: supplierCtx(sup, po.supplierName), supplierRecord: sup, today: t, next, viewer });
}

/** as: 'user' in the queue page (the viewer's permissions apply); an account id from the development trigger. */
export async function queuePayload({ as = 'user', projectKey = null, location = null } = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return { setup: false };
  // JSM shows the queue page in every service project; only the Arrivals project has POs.
  if (projectKey && projectKey !== st.projectKey) {
    const path = String(location || '').replace(/^https?:\/\/[^/]+/, '').replace(`/projects/${projectKey}/`, `/projects/${st.projectKey}/`);
    return { setup: true, elsewhere: { key: st.projectKey, name: st.projectName || st.projectKey, href: path.includes(`/projects/${st.projectKey}/`) ? path : `/jira/servicedesk/projects/${st.projectKey}/queues` } };
  }
  const issues = await search(`project = "${st.projectKey}" AND issue.property[arrivals].po IS NOT EMPTY ORDER BY arrivalsNeed ASC`, ['summary', 'assignee', 'status'], { max: 500, as, properties: ['arrivals'] });
  const suppliers = await listSuppliers();
  return { setup: true, sample: Boolean(st.sample), ...queueRows(issues, { settings: st, suppliers, today: today(st), assess: (po, sup) => reassess(po, st, sup) }) };
}

export async function adminPayload(user) {
  const st = await getSettings();
  const [desks, suppliers, usage] = await Promise.all([listServiceDesks().catch(() => []), listSuppliers(), usageToday()]);
  // JSM only treats the buyer's replies as an agent's when they're on the project's service team.
  const buyerAgent = st?.setupDone && st.projectKey && st.buyer?.accountId ? await isAgent(st.projectKey, st.buyer.accountId).catch(() => null) : null;
  return {
    settings: st, user, desks, usage, buyerAgent,
    suppliers: suppliers.map((s) => ({ key: s.key, name: s.name, what: s.what, bpiVendor: s.bpiVendor, category: s.category, transitDays: s.transitDays, lead: s.stats?.lead, slip: s.stats?.slip, reliable: s.stats?.reliable, sample: s.sample })),
  };
}

export async function expeditePayload(issueKey, lineNo, user) {
  const [po, st] = await Promise.all([loadPO(issueKey), getSettings()]);
  if (!po) return { text: '' };
  const sup = await getSupplier(po.supplierKey);
  const fresh = reassess(po, st, sup);
  const line = fresh.lines.find((l) => String(l.no) === String(lineNo)) || fresh.lines.find((l) => l.risk === 'late') || fresh.lines[0];
  return { text: expediteDraft({ po: fresh, line, contactName: po.contact?.name, buyerName: user?.displayName || st.buyer?.name, today: today(st) }) };
}
