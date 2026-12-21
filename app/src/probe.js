// Temporary platform probe (development only). Removed before the production deploy.
// Called from a web trigger with a JSON body; guarded by the ARRIVALS_DEV_TOKEN variable.
import api, { route } from '@forge/api';
import { chat } from '@forge/llm';

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(body),
});

async function call(label, fn) {
  const t0 = Date.now();
  try {
    const res = await fn();
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text.slice(0, 600); }
    return { label, status: res.status, ms: Date.now() - t0, body };
  } catch (e) {
    return { label, error: String(e?.message || e), ms: Date.now() - t0 };
  }
}

const adf = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

export const probe = async (req) => {
  const token = req?.headers?.['x-arrivals-dev-token']?.[0];
  if (!process.env.ARRIVALS_DEV_TOKEN || token !== process.env.ARRIVALS_DEV_TOKEN) return json(403, { error: 'forbidden' });
  let input = {};
  try { input = JSON.parse(req.body || '{}'); } catch { return json(400, { error: 'bad json' }); }
  const out = [];
  const { step, serviceDeskId = '21', key, adminAccountId, customerEmail } = input;

  if (step === 'basics') {
    out.push(await call('app myself', () => api.asApp().requestJira(route`/rest/api/3/myself`)));
    out.push(await call('request types', () => api.asApp().requestJira(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype`)));
    out.push(await call('fields (request type / organizations)', () => api.asApp().requestJira(route`/rest/api/3/field`)));
  }

  if (step === 'create') {
    const { requestTypeId } = input;
    out.push(await call('create request as app', () => api.asApp().requestJira(route`/rest/servicedeskapi/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceDeskId,
        requestTypeId,
        requestFieldValues: { summary: 'PO PROBE-1 · Probe Supplier', description: 'Platform probe. Safe to delete.' },
      }),
    })));
  }

  if (step === 'property') {
    const value = {
      v: 1, po: 'PROBE-1', supplier: 'Probe Supplier', mode: 'auto',
      summary: { risk: 'late', need: '2026-01-14', expected: '2026-01-16', daysLate: 2 },
      lines: [{ no: '10', material: 'TIN-5L', need: '2026-01-14' }, { no: '20', material: 'LID-5L', need: '2026-01-20' }],
      needs: ['2026-01-14', '2026-01-20'],
    };
    out.push(await call('set issue property', () => api.asApp().requestJira(route`/rest/api/3/issue/${key}/properties/arrivals`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
    })));
  }

  if (step === 'jql') {
    for (const jql of [
      'issue.property[arrivals].po = "PROBE-1"',
      'arrivalsPO = "PROBE-1"',
      'arrivalsRisk = "late"',
      'arrivalsNeed <= "2026-01-15"',
      'arrivalsLineNeed <= "2026-01-15"',
    ]) {
      out.push(await call(`jql: ${jql}`, () => api.asApp().requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jql, fields: ['summary'], maxResults: 5 }),
      })));
    }
  }

  if (step === 'comments') {
    out.push(await call('internal comment as app (with property)', () => api.asApp().requestJira(route`/rest/api/3/issue/${key}/comment`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        body: adf('Probe: internal note written by the app.'),
        properties: [{ key: 'sd.public.comment', value: { internal: true } }, { key: 'arrivals', value: { by: 'arrivals', kind: 'probe' } }],
      }),
    })));
    if (adminAccountId) {
      out.push(await call('internal comment as admin (offline impersonation)', () => api.asUser(adminAccountId).requestJira(route`/rest/api/3/issue/${key}/comment`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: adf('Probe: internal note written by the app on behalf of the admin.'),
          properties: [{ key: 'sd.public.comment', value: { internal: true } }, { key: 'arrivals', value: { by: 'arrivals', kind: 'probe-as-user' } }],
        }),
      })));
      out.push(await call('JSM comment as admin (impersonation, internal)', () => api.asUser(adminAccountId).requestJira(route`/rest/servicedeskapi/request/${key}/comment`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: 'Probe: JSM API internal comment on behalf of the admin.', public: false }),
      })));
    }
  }

  if (step === 'customer') {
    // Creates (or finds) a JSM customer with a plus-addressed site-owner email, adds it to the service desk,
    // then makes it the reporter of the probe request. The response is reduced so no email is echoed.
    const c = await call('create customer', () => api.asApp().requestJira(route`/rest/servicedeskapi/customer`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: customerEmail, displayName: 'Probe Supplier Contact' }),
    }));
    out.push({ label: c.label, status: c.status, accountId: c.body?.accountId, error: c.status >= 300 ? c.body : undefined });
    let accountId = c.body?.accountId;
    if (!accountId) {
      const s = await call('find user', () => api.asApp().requestJira(route`/rest/api/3/user/search?query=${customerEmail}`));
      accountId = Array.isArray(s.body) ? s.body[0]?.accountId : undefined;
      out.push({ label: 'find user', status: s.status, accountId });
    }
    if (accountId) {
      out.push(await call('add customer to service desk', () => api.asApp().requestJira(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/customer`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accountIds: [accountId] }),
      })));
      out.push(await call('change reporter to customer', () => api.asApp().requestJira(route`/rest/api/3/issue/${key}?notifyUsers=false`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { reporter: { accountId } } }),
      })));
      const r = await call('read request', () => api.asApp().requestJira(route`/rest/servicedeskapi/request/${key}`));
      out.push({ label: r.label, status: r.status, reporterType: r.body?.reporter?.accountId === accountId ? 'customer' : 'other', currentStatus: r.body?.currentStatus?.status });
    }
  }

  if (step === 'transitions') {
    out.push(await call('transitions', () => api.asApp().requestJira(route`/rest/api/3/issue/${key}/transitions`)));
  }

  if (step === 'llm') {
    const t0 = Date.now();
    try {
      const res = await chat({
        model: input.model || 'claude-haiku-5-5',
        messages: [
          { role: 'system', content: 'You extract delivery promises from supplier emails.' },
          { role: 'user', content: 'Today is Mon 2026-12-21. PO lines: 10 = 4000 tins 5L. Supplier wrote: "we can ship 2000 tins fri, rest the week after – waiting on coil". Call record_reply.' },
        ],
        max_completion_tokens: 800,
        tools: [{
          type: 'function',
          function: {
            name: 'record_reply',
            description: 'Record each delivery statement.',
            parameters: {
              type: 'object',
              properties: {
                statements: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      line: { type: 'string' }, qty: { type: 'number' }, date: { type: 'string', description: 'ISO date' },
                      kind: { type: 'string', enum: ['ship', 'dock', 'ready', 'unknown'] }, quote: { type: 'string' },
                    },
                    required: ['line', 'kind', 'quote'],
                  },
                },
              },
              required: ['statements'],
            },
          },
        }],
        tool_choice: { type: 'function', function: { name: 'record_reply' } },
      });
      out.push({ label: 'llm tool call', ms: Date.now() - t0, finish: res?.choices?.[0]?.finish_reason, message: res?.choices?.[0]?.message, usage: res?.usage });
    } catch (e) {
      out.push({ label: 'llm tool call', ms: Date.now() - t0, error: String(e?.message || e) });
    }
  }

  return json(200, { step, out });
};
