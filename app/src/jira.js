// Thin REST helpers. Every call states who makes it: the app, the current user, or (offline) the buyer.
import api, { route } from '@forge/api';

export class JiraError extends Error {
  constructor(status, body, label) {
    super(`${label || 'Jira'} ${status}: ${typeof body === 'string' ? body.slice(0, 300) : JSON.stringify(body).slice(0, 300)}`);
    this.status = status;
    this.body = body;
  }
}

const actor = (as) => (as === 'user' ? api.asUser() : as && as !== 'app' ? api.asUser(as) : api.asApp());

/** as: 'app' (default) | 'user' (current user) | accountId (offline impersonation) */
export async function rest(path, { method = 'GET', body, as = 'app', label, ok = [], headers = {} } = {}) {
  const res = await actor(as).requestJira(path, {
    method,
    headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok && !ok.includes(res.status)) throw new JiraError(res.status, data, label || `${method} ${String(path).split('?')[0]}`);
  return { status: res.status, data };
}

export const getIssue = async (key, fields = 'summary,status,assignee,reporter,project', as = 'app') =>
  (await rest(route`/rest/api/3/issue/${key}?fields=${fields}`, { as, label: 'get issue' })).data;

export async function getProperty(key, prop) {
  const r = await rest(route`/rest/api/3/issue/${key}/properties/${prop}`, { ok: [404], label: 'get property' });
  return r.status === 404 ? null : r.data?.value ?? null;
}

export const setProperty = (key, prop, value) =>
  rest(route`/rest/api/3/issue/${key}/properties/${prop}`, { method: 'PUT', body: value, label: 'set property' });

/** Adds a comment. internal = JSM internal note. marker = comment property recording that Arrivals wrote it. */
export async function addComment(key, adf, { internal = true, as = 'app', marker } = {}) {
  const properties = [{ key: 'sd.public.comment', value: { internal } }];
  if (marker) properties.push({ key: 'arrivals', value: { by: 'arrivals', ...marker } });
  return (await rest(route`/rest/api/3/issue/${key}/comment`, { method: 'POST', body: { body: adf, properties }, as, label: 'add comment' })).data;
}

export const assign = (key, accountId, as = 'app') =>
  rest(route`/rest/api/3/issue/${key}/assignee`, { method: 'PUT', body: { accountId: accountId || null }, as, label: 'assign' });

export const setReporter = (key, accountId) =>
  rest(route`/rest/api/3/issue/${key}?notifyUsers=false`, { method: 'PUT', body: { fields: { reporter: { accountId } } }, label: 'set reporter' });

/**
 * Moves the issue to the first available transition whose target status name matches one of names, setting a
 * resolution when the transition asks for one. Returns the new status name, or null when no such transition is
 * available to this caller.
 */
export async function transitionTo(key, names, as = 'app') {
  const { data } = await rest(route`/rest/api/3/issue/${key}/transitions?expand=transitions.fields`, { as, label: 'transitions' });
  const wanted = names.map((n) => n.toLowerCase());
  const tr = (data?.transitions || []).find((t) => wanted.includes(String(t.to?.name || '').toLowerCase()));
  if (!tr) return null;
  const res = tr.fields?.resolution;
  const allowed = res?.allowedValues || [];
  const resolution = res ? (allowed.find((v) => v.name === 'Done') || allowed[0]) : null;
  const body = { transition: { id: tr.id }, ...(resolution ? { fields: { resolution: { id: resolution.id } } } : {}) };
  await rest(route`/rest/api/3/issue/${key}/transitions`, { method: 'POST', body, as, label: 'transition' });
  return tr.to.name;
}

/**
 * Tries each caller in turn. In service projects only agents can move requests, and the app's own account may not
 * count as one, so callers that act for the buyer pass the buyer first.
 */
export async function moveTo(key, names, callers) {
  for (const as of callers) {
    try {
      const to = await transitionTo(key, names, as);
      if (to) return to;
    } catch (e) {
      console.log('transition failed', JSON.stringify({ key, to: names[0], as: as === 'app' ? 'app' : 'buyer', error: String(e.message).slice(0, 200) }));
    }
  }
  console.log('transition not available', JSON.stringify({ key, to: names[0], callers: callers.map((a) => (a === 'app' ? 'app' : 'buyer')) }));
  return null;
}

/** Runs a JQL search and returns all matching issues (paged). */
export async function search(jql, fields = ['summary'], { max = 500, as = 'app', properties = [] } = {}) {
  const out = [];
  let nextPageToken;
  do {
    const { data } = await rest(route`/rest/api/3/search/jql`, {
      method: 'POST', as, label: 'search',
      body: { jql, fields, properties, maxResults: Math.min(100, max - out.length), ...(nextPageToken ? { nextPageToken } : {}) },
    });
    out.push(...(data?.issues || []));
    nextPageToken = data?.nextPageToken;
  } while (nextPageToken && out.length < max);
  return out;
}

export const myself = async (as = 'user') => (await rest(route`/rest/api/3/myself`, { as, label: 'myself' })).data;

/** A user's display name. Trigger payloads carry the author's account id and type, not always the name. */
export const userName = async (accountId) =>
  (await rest(route`/rest/api/3/user?accountId=${accountId}`, { label: 'user' })).data?.displayName || null;

/** Plain text from an ADF document (paragraphs, line breaks, lists, mentions). */
export function adfToText(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  const kids = (n) => (n.content || []).map(adfToText);
  switch (node.type) {
    case 'doc': return kids(node).join('\n\n').replace(/\n{3,}/g, '\n\n').trim();
    case 'paragraph': case 'heading': return kids(node).join('');
    case 'text': return node.text || '';
    case 'hardBreak': return '\n';
    case 'mention': return node.attrs?.text || '@someone';
    case 'emoji': return node.attrs?.text || '';
    case 'inlineCard': case 'blockCard': return node.attrs?.url || '';
    case 'bulletList': case 'orderedList': return (node.content || []).map((li) => `- ${adfToText(li)}`).join('\n');
    case 'listItem': return kids(node).join('\n');
    case 'blockquote': return kids(node).map((l) => `> ${l}`).join('\n');
    case 'codeBlock': return kids(node).join('');
    case 'table': return (node.content || []).map((row) => (row.content || []).map(adfToText).join(' | ')).join('\n');
    case 'tableRow': return (node.content || []).map(adfToText).join(' | ');
    case 'tableCell': case 'tableHeader': return kids(node).join(' ');
    default: return kids(node).join('');
  }
}
