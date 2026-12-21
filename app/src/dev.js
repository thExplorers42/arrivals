// Development-only web trigger: runs one labelled eval case through the real extraction pipeline.
// Guarded by the ARRIVALS_DEV_TOKEN variable; not part of the production manifest.
import { readReply } from './llm.js';

const json = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) });

export const evalCase = async (req) => {
  const token = req?.headers?.['x-arrivals-dev-token']?.[0];
  if (!process.env.ARRIVALS_DEV_TOKEN || token !== process.env.ARRIVALS_DEV_TOKEN) return json(403, { error: 'forbidden' });
  let body;
  try { body = JSON.parse(req.body || '{}'); } catch { return json(400, { error: 'bad json' }); }
  const c = body.case;
  if (!c?.po?.lines) return json(400, { error: 'case missing' });
  const input = {
    today: c.today,
    locale: c.locale,
    asked: c.asked,
    supplierName: c.supplierName || 'the supplier',
    po: { number: c.po.number, orderDate: c.po.orderDate, lines: c.po.lines.map((l) => ({ ...l, received: 0 })) },
    text: c.text,
  };
  const r = await readReply(input, { model: body.model });
  return json(200, { id: c.id, result: r.result, raw: r.raw, usage: r.usage, ms: r.ms, attempts: r.attempts, error: r.error || null });
};

// Development-only: drives setup, the agent and the actions without a browser (the dev web trigger
// has no user, so calls that would run as the clicking user impersonate the given admin instead).
import { createRequest, poSummary, resetSample, setupPOs, setupProject, setupSuppliers } from './setup.js';
import { reassess, savePO } from './store.js';
import { addWorkdays, addDays } from './core/dates.js';
import { addElsewhereReply, buyerDecision, handleSupplierText, runAgent } from './agent.js';
import { getSettings, loadPO, today } from './store.js';
import { lozenge } from './view.js';
import { adminPayload, expeditePayload, panelPayload, queuePayload } from './payloads.js';
import { rest } from './jira.js';
import { route } from '@forge/api';
import * as actions from './actions.js';
import { applyImport, previewImport, sampleReport } from './importer.js';

export const devRun = async (req) => {
  const token = req?.headers?.['x-arrivals-dev-token']?.[0];
  if (!process.env.ARRIVALS_DEV_TOKEN || token !== process.env.ARRIVALS_DEV_TOKEN) return json(403, { error: 'forbidden' });
  let b;
  try { b = JSON.parse(req.body || '{}'); } catch { return json(400, { error: 'bad json' }); }
  const admin = b.admin; // { accountId, displayName, timeZone }
  try {
    let out;
    switch (b.op) {
      case 'setupProject': out = await setupProject({ key: b.key, name: b.name || 'Supplier deliveries', user: admin, timezone: admin.timeZone, as: admin.accountId, emailMode: b.emailMode || 'example', ownEmail: b.ownEmail || null }); break;
      case 'setupSuppliers': out = await setupSuppliers(); break;
      case 'resetSample': out = await resetSample({ as: admin.accountId }); break;
      case 'setupPOs': out = await setupPOs({ from: b.from || 0, count: b.count || 4 }); break;
      case 'runAgent': out = await runAgent(b.issueKey, { trigger: b.trigger || 'hourly' }); out = { action: out.action, reason: out.reason, summary: out.po?.summary, agent: out.po?.agent }; break;
      case 'reply': out = await handleSupplierText(b.issueKey, { text: b.text, source: { type: 'email', name: b.name || 'Supplier' } }); out = { step: out.step, reason: out.reason, changes: out.changes, needsHuman: out.needsHuman, reasons: out.reasons, summary: out.po?.summary, agent: out.po?.agent }; break;
      case 'elsewhere': out = await addElsewhereReply(b.issueKey, { text: b.text, how: b.how || 'phone', user: admin, as: admin.accountId }); out = { step: out.step, reason: out.reason, changes: out.changes, needsHuman: out.needsHuman, reasons: out.reasons }; break;
      case 'decide': out = await buyerDecision(b.issueKey, b.decision, { user: admin, text: b.text, lineNo: b.lineNo, qty: b.qty, date: b.date, as: admin.accountId }); out = { summary: out.summary, agent: out.agent }; break;
      case 'importSample': out = await sampleReport(); break;
      case 'importPreview': out = await previewImport({ text: b.text, dateOrder: b.dateOrder, sample: Boolean(b.sample), user: admin }); break;
      case 'importApply': out = await applyImport({ id: b.id, from: b.from || 0, receiveMissing: Boolean(b.receiveMissing), user: admin }); break;
      case 'panel': out = await panelPayload(b.issueKey, b.viewer === undefined ? admin.accountId : b.viewer); break;
      case 'queue': out = await queuePayload({ as: admin.accountId }); break;
      case 'expediteDraft': out = await expeditePayload(b.issueKey, b.lineNo, admin); break;
      case 'admin': out = await adminPayload({ accountId: admin.accountId, displayName: admin.displayName, timeZone: admin.timeZone }); break;
      case 'customerComment': {
        // Posts a public reply as the supplier contact's own customer account, so the real comment
        // trigger runs exactly as it does for an emailed reply (email ingestion itself is a human check).
        const po = await loadPO(b.issueKey);
        const r = await rest(route`/rest/servicedeskapi/request/${b.issueKey}/comment`, { method: 'POST', as: po.contact.accountId, body: { body: b.text, public: true }, label: 'customer comment' });
        out = { commentId: r.data?.id, author: r.data?.author?.displayName };
        break;
      }
      case 'selfTestPO': {
        // Scratch-project PO whose supplier contact is the admin, so a reply the admin posts through the
        // ordinary REST API (not via the app) fires the real comment trigger end to end.
        const st = await getSettings();
        const t = today(st);
        const sup = null; // no supplier record: a self-test must not teach a demo supplier anything
        const number = b.number || `9900${String(Date.now()).slice(-6)}`;
        const key = await createRequest({ serviceDeskId: b.serviceDeskId, requestTypeId: b.requestTypeId, summary: `${poSummary(number, 'Self-test supplier')} (trigger test)`, description: 'Trigger test: the supplier contact is the site admin, so an ordinary REST comment from the admin acts as the supplier reply.' });
        const lines = [
          { no: '10', material: 'TIN-5L-OT', description: '5 L open-top tin, lacquered', qty: 4000, uom: 'pcs', need: addWorkdays(t, 8, st.holidays || []), received: 0, receipts: [], plan: [] },
          { no: '20', material: 'LID-5L', description: '5 L lid for open-top tin', qty: 4000, uom: 'pcs', need: addWorkdays(t, 8, st.holidays || []), received: 0, receipts: [], plan: [] },
        ];
        const rec = {
          v: 1, po: number, number, supplierKey: 'selftest', supplierName: 'Self-test supplier', orderDate: addDays(t, -24), selfTest: true,
          buyer: st.buyer, contact: { accountId: admin.accountId, name: admin.displayName }, lines,
          agent: { mode: 'auto', askKind: 'dates', lastAsked: addWorkdays(t, -1, st.holidays || []), lastEmail: addWorkdays(t, -1, st.holidays || []), contactedAt: addWorkdays(t, -1, st.holidays || []), nudges: 0, followUps: 0 },
          log: [],
        };
        await savePO(key, rec, { settings: st, supplier: sup });
        out = { key };
        break;
      }
      case 'lozenge': out = lozenge(await loadPO(b.issueKey)); break;
      case 'po': out = await loadPO(b.issueKey); break;
      case 'action': out = await actions[b.name](b.payload || {}, {}, { as: admin.accountId }); break;
      default: return json(400, { error: `unknown op ${b.op}` });
    }
    return json(200, { ok: true, out });
  } catch (e) {
    console.log('devRun failed', JSON.stringify({ op: b.op, error: String(e?.message || e) }));
    return json(500, { ok: false, error: String(e?.message || e), status: e?.status || null, body: e?.body || null });
  }
};
