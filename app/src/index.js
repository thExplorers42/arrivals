import api, { route } from '@forge/api';
import Resolver from '@forge/resolver';
import { chat } from '@forge/llm';

export const getLineStatus = async (payload) => {
  console.log('get-line-status called', JSON.stringify({ issueKey: payload?.issueKey }));
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${payload.issueKey}?fields=summary,status,assignee`);
  const j = await res.json();
  return { key: payload.issueKey, summary: j.fields?.summary, status: j.fields?.status?.name };
};

export const onComment = async (event) => {
  const c = event?.comment || {};
  console.log('comment event', JSON.stringify({
    issue: event?.issue?.key, selfGenerated: event?.selfGenerated, atlassianIdIsAuthor: event?.atlassianId === c.author?.accountId,
    authorType: c.author?.accountType, authorName: c.author?.displayName, jsdPublic: c.jsdPublic, visibility: c.visibility,
    commentKeys: Object.keys(c), eventKeys: Object.keys(event || {}), include: event?.payloadIncludeProperties,
    bodyType: typeof c.body, bodyStart: typeof c.body === 'string' ? c.body.slice(0, 60) : JSON.stringify(c.body || '').slice(0, 120),
  }));
};

export const llmProbe = async () => {
  const started = Date.now();
  try {
    const res = await chat({
      model: 'claude-haiku-5-5',
      messages: [
        { role: 'system', content: 'Reply with JSON only.' },
        { role: 'user', content: 'Extract the date from: "we can ship the 120 pcs on 8th Jan". Today is 2026-12-21. Reply {"date":"YYYY-MM-DD"}.' },
      ],
      max_completion_tokens: 100,
    });
    const body = { ok: true, ms: Date.now() - started, res };
    console.log('llm probe ok', JSON.stringify(body).slice(0, 800));
    return { statusCode: 200, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) };
  } catch (e) {
    const body = { ok: false, ms: Date.now() - started, error: String(e?.message || e), details: e?.context || e?.code || null };
    console.log('llm probe failed', JSON.stringify(body));
    return { statusCode: 500, headers: { 'Content-Type': ['application/json'] }, body: JSON.stringify(body) };
  }
};

const resolver = new Resolver();
resolver.define('ping', async ({ context }) => ({ ok: true, issueKey: context?.extension?.issue?.key }));
export const handler = resolver.getDefinitions();
