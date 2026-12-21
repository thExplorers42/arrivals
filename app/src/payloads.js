// What each screen's load resolver returns. Shared by the resolvers and the development trigger, so
// captured screen data is exactly what the screens get.
import { search } from './jira.js';
import { getSettings, getSupplier, listSuppliers, loadPO, reassess, supplierCtx, today, usageToday } from './store.js';
import { listServiceDesks } from './setup.js';
import { panelView, queueRows } from './view.js';
import { expediteDraft } from './core/templates.js';

export async function panelPayload(issueKey) {
  const [po, st] = await Promise.all([loadPO(issueKey), getSettings()]);
  if (!po) return { tracked: false };
  const sup = await getSupplier(po.supplierKey);
  return panelView(reassess(po, st, sup), { settings: st, supplier: supplierCtx(sup, po.supplierName), supplierRecord: sup, today: today(st) });
}

/** as: 'user' in the queue page (the viewer's permissions apply); an account id from the development trigger. */
export async function queuePayload({ as = 'user' } = {}) {
  const st = await getSettings();
  if (!st?.setupDone) return { setup: false };
  const issues = await search(`project = "${st.projectKey}" AND issue.property[arrivals].po IS NOT EMPTY ORDER BY arrivalsNeed ASC`, ['summary', 'assignee', 'status'], { max: 500, as, properties: ['arrivals'] });
  const suppliers = await listSuppliers();
  return { setup: true, ...queueRows(issues, { settings: st, suppliers, today: today(st), assess: (po, sup) => reassess(po, st, sup) }) };
}

export async function adminPayload(user) {
  const st = await getSettings();
  const [desks, suppliers, usage] = await Promise.all([listServiceDesks().catch(() => []), listSuppliers(), usageToday()]);
  return {
    settings: st, user, desks, usage,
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
