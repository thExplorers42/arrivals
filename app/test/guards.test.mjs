// Guards around Arrivals' writes and its Forge LLM use. These run the real actions.js and llm.js, with Jira,
// storage, the agent and Forge LLM replaced by stubs (node --experimental-test-module-mocks, see package.json).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

const BUYER = { accountId: 'acc-buyer', name: 'Dana Buyer' };
const SETTINGS = { setupDone: true, projectKey: 'SDL', buyer: BUYER };
const PO = { number: '4500018398', supplierKey: 'valmont', supplierName: 'Valmont Polymers', agent: { mode: 'auto' }, lines: [] };

const state = {};
const calls = { runAgent: [], permission: [], role: [] };
function reset(over = {}) {
  Object.assign(state, { caller: null, agentPermission: false, permissionFails: false, roleMember: false }, over);
  for (const k of Object.keys(calls)) calls[k].length = 0;
}

mock.module('../src/jira.js', {
  exports: {
    myself: async () => { if (!state.caller) throw new Error('401 Unauthorized'); return state.caller; },
    search: async () => [{ key: 'SDL-84', properties: { arrivals: PO } }],
  },
});
mock.module('../src/store.js', {
  exports: { getSettings: async () => SETTINGS, listSuppliers: async () => state.suppliers || [], supplierCtx: (s, name) => ({ name, transitDays: s?.transitDays || 0, lead: s?.stats?.lead || { n: 0 }, slip: s?.stats?.slip || { n: 0 } }), reassess: (po) => po, today: () => '2026-12-21' },
});
mock.module('../src/agent.js', {
  exports: {
    addElsewhereReply: async () => state.reply || {},
    runAgent: async (key, opts) => {
      calls.runAgent.push({ key, ...opts });
      return { action: 'recheck', sent: 'Hi Tim, still on track?', reason: `Checked now by ${opts.by.name}${opts.by.via ? ` via ${opts.by.via}` : ''}` };
    },
  },
});
mock.module('../src/setup.js', {
  exports: {
    hasAgentPermission: async (projectKey, as) => {
      calls.permission.push({ projectKey, as });
      if (state.permissionFails) throw new Error('Jira did not report the SERVICEDESK_AGENT permission');
      return state.agentPermission;
    },
    isAgent: async (projectKey, accountId) => { calls.role.push({ projectKey, accountId }); return state.roleMember; },
  },
});
let chatImpl = async () => { throw new Error('chat not set'); };
let chatCalls = 0;
mock.module('@forge/llm', { exports: { chat: async (req) => { chatCalls += 1; return chatImpl(req); } } });

const { askSupplierNow, checkPromise, logSupplierUpdate } = await import('../src/actions.js');
const { readReply, QUOTA_REASON } = await import('../src/llm.js');

test('ask-supplier-now: someone who is neither the buyer nor on the service team is refused, and nothing goes to the supplier', async () => {
  reset({ caller: { accountId: 'acc-viewer', displayName: 'Vic Viewer' } });
  const r = await askSupplierNow({ po: 'SDL-84' }, {}, { via: 'mcp' });
  assert.equal(r.error, 'Only the buyer or someone on the SDL service team can write to a supplier. Ask Dana Buyer instead.');
  assert.equal(calls.runAgent.length, 0);
  assert.deepEqual(calls.permission, [{ projectKey: 'SDL', as: 'user' }], 'checked as the calling user');
});

test('ask-supplier-now: an agent added through a group (JSM permission yes, not a named role member) may ask, and is named', async () => {
  reset({ caller: { accountId: 'acc-agent', displayName: 'Ana Agent' }, agentPermission: true });
  const r = await askSupplierNow({ po: '4500018398' }, {}, { via: 'mcp' });
  assert.equal(r.error, undefined);
  assert.deepEqual(r, { request: 'SDL-84', supplier: 'Valmont Polymers', contact: null, did: 'Asked whether the date still holds.', messageSent: 'Hi Tim, still on track?', reason: 'Checked now by Ana Agent via an AI assistant', from: 'Ana Agent' });
  assert.equal(calls.runAgent.length, 1);
  assert.deepEqual(calls.runAgent[0].by, { accountId: 'acc-agent', name: 'Ana Agent', via: 'an AI assistant' });
  assert.equal(calls.role.length, 0, 'the role list is only a fallback');
});

test('ask-supplier-now: the buyer may ask without any permission lookup; via Rovo it says so', async () => {
  reset({ caller: { accountId: 'acc-buyer', displayName: 'Dana Buyer' } });
  const r = await askSupplierNow({ po: 'SDL-84' }, {}, { via: 'rovo' });
  assert.equal(r.reason, 'Checked now by Dana Buyer via Rovo');
  assert.equal(calls.permission.length, 0);
});

test('ask-supplier-now: if Jira does not report the agent permission, the service team role decides', async () => {
  reset({ caller: { accountId: 'acc-agent', displayName: 'Ana Agent' }, permissionFails: true, roleMember: true });
  assert.equal((await askSupplierNow({ po: 'SDL-84' }, {}, { via: 'mcp' })).did, 'Asked whether the date still holds.');
  assert.deepEqual(calls.role, [{ projectKey: 'SDL', accountId: 'acc-agent' }]);

  reset({ caller: { accountId: 'acc-viewer', displayName: 'Vic Viewer' }, permissionFails: true, roleMember: false });
  assert.match((await askSupplierNow({ po: 'SDL-84' }, {}, { via: 'mcp' })).error, /^Only the buyer or someone on the SDL service team/);
  assert.equal(calls.runAgent.length, 0);
});

test('ask-supplier-now: when Arrivals cannot tell who is asking, it refuses', async () => {
  reset({ caller: null });
  const r = await askSupplierNow({ po: 'SDL-84' }, {}, { via: 'mcp' });
  assert.equal(r.error, "Arrivals couldn't tell who is asking, so it won't write to the supplier.");
  assert.equal(calls.runAgent.length, 0);
});

const replyInput = () => ({
  today: '2026-12-21', supplierName: 'Hollis Can Co.', asked: 'dates', text: 'we can ship 2000 tins thu, rest the week after',
  po: { number: '4500018342', lines: [{ no: '10', qty: 4000, uom: 'pcs', description: '5 L open-top tin', need: '2027-01-04' }] },
});

test('reading: when the hourly Forge LLM quota is used up, Arrivals does not retry and tells the buyer why', async () => {
  chatCalls = 0;
  chatImpl = async () => { throw Object.assign(new Error('Usage quota exceeded'), { status: 429, code: 'FORGE_LLMS_USAGE_QUOTA_EXCEEDED' }); };
  const r = await readReply(replyInput());
  assert.equal(chatCalls, 1);
  assert.equal(r.quota, true);
  assert.equal(r.result.needsHuman, true);
  assert.deepEqual(r.result.reasons, [QUOTA_REASON]);
  assert.deepEqual(r.result.lines, {}, 'nothing is guessed');
});

test('reading: any other failure is retried once, then handed to the buyer', async () => {
  chatCalls = 0;
  chatImpl = async () => { throw Object.assign(new Error('Bad gateway'), { status: 502 }); };
  const r = await readReply(replyInput());
  assert.equal(chatCalls, 2);
  assert.equal(r.quota, false);
  assert.deepEqual(r.result.reasons, ["Arrivals couldn't read this reply automatically"]);
});

test('logging a supplier update answers with the expected date, not the date the supplier gave', async () => {
  reset({ caller: { accountId: BUYER.accountId, displayName: BUYER.name } });
  state.reply = {
    step: 'buyerHandling', changes: [{ no: '10', text: 'ships Tue 22 Dec' }],
    po: { ...PO, lines: [{ no: '10', description: '5 L tin', qty: 4000, uom: 'pcs', need: '2027-01-04', plan: [{ kind: 'ship', date: '2026-12-22', quote: 'ship tomorrow' }], expected: { date: '2026-12-28' }, risk: 'onTrack' }] },
  };
  const r = await logSupplierUpdate({ po: '4500018398', text: 'all ship tomorrow', how: 'phone' }, {}, { via: 'rovo' });
  state.reply = null;
  assert.deepEqual(r.lines.map((l) => [l.line, l.expectedText, l.status]), [['10', 'Mon 28 Dec', 'onTrack']]);
});

test('logging an update that hands the PO to the buyer says the buyer is needed', async () => {
  for (const [step, needsHuman, expected] of [['handToBuyer', false, true], ['readBack', false, false], ['none', true, true]]) {
    state.reply = { step, needsHuman, changes: [] };
    const r = await logSupplierUpdate({ po: '4500018398', text: 'all ship tomorrow', how: 'phone' }, {}, { via: 'mcp' });
    assert.equal(r.needsBuyer, expected, step);
  }
});

const VALMONT = { key: 'valmont', name: 'Valmont Polymers', transitDays: 2, stats: { slip: { n: 9, late: 6, median: 3, p80: 6 } } };

test('check-promise: a ship date from a supplier who runs late becomes a later dock date, compared with the need date', async () => {
  reset({ suppliers: [VALMONT] });
  const r = await checkPromise({ supplier: 'valmont', promisedDate: '2026-12-22', neededBy: '2026-12-25' }, {}, { via: 'mcp' });
  assert.equal(r.atDockIfKept, '2026-12-24', 'ships Tuesday, two working days in transit');
  assert.equal(r.expected, '2026-12-28', 'three days later is a Sunday, so the next open day');
  assert.equal(r.inTime, 'no');
  assert.equal(r.workingDaysLate, 1);
  assert.equal(r.verdict, 'plan for Mon 28 Dec, not Thu 24 Dec');
  assert.equal(r.promisesKept, '3 of 9');
  assert.equal(r.recorded, false);
  assert.equal(calls.runAgent.length, 0, 'nothing is written');
});

test('check-promise: a reliable supplier is believed, few promises give no verdict, and bad input is explained', async () => {
  reset({ suppliers: [{ ...VALMONT, stats: { slip: { n: 8, late: 1, median: 0, p80: 0 } } }] });
  const ok = await checkPromise({ po: '4500018398', promisedDate: '2026-12-23', meaning: 'arrives', neededBy: '2026-12-24' });
  assert.deepEqual([ok.verdict, ok.expected, ok.inTime, ok.po], ['believe it', '2026-12-23', 'yes', '4500018398']);
  state.suppliers = [{ ...VALMONT, stats: { slip: { n: 1, late: 1, median: 5 } } }];
  assert.equal((await checkPromise({ supplier: 'Valmont', promisedDate: '2026-12-23' })).verdict, 'too few past promises to judge');
  assert.match((await checkPromise({ supplier: 'Valmont', promisedDate: 'Tuesday' })).error, /YYYY-MM-DD/);
  assert.match((await checkPromise({ supplier: 'Valmont', promisedDate: '2026-12-01' })).error, /already passed/);
  assert.match((await checkPromise({ supplier: 'Nobody', promisedDate: '2026-12-23' })).error, /Known suppliers: Valmont Polymers/);
});
