#!/usr/bin/env node
// Renders Arrivals' three UI Kit screens (Delivery panel, Supplier deliveries queue page, admin page) in Node,
// without a browser, from real resolver output captured on the demo site (scripts/capture-ui.sh).
// It runs the real screen code with the real @forge/react reconciler, catches runtime errors, prints each
// screen as an outline, and saves the UI Kit tree to .dev/ui/<screen>-<case>.json for
// tools/ui-preview/shoot.mjs to draw with Atlaskit components.
// Adapted from the machine-change-log / robotaxi-reports renderers (same author).
//
//   node scripts/render-ui.mjs                               # every case
//   node scripts/render-ui.mjs delivery:hero --print
//   node scripts/render-ui.mjs delivery:split --click "Ask to expedite" --print
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const APP = path.join(ROOT, 'app');
const OUT = path.join(ROOT, '.dev/ui');
const CAP = path.join(OUT, 'captures');
const ESBUILD = path.join(ROOT, 'tools/ui-preview/node_modules/.bin/esbuild');
fs.mkdirSync(OUT, { recursive: true });

// Real names from the demo site (the admin who ran setup) are replaced, so screenshots can be shared.
const MASK = (process.env.ARRIVALS_MASK_NAMES || '').split(',').map((x) => x.trim()).filter(Boolean);
const cap = (name) => {
  const file = path.join(CAP, `${name}.json`);
  if (!fs.existsSync(file)) return { error: `no capture ${name} (run scripts/capture-ui.sh)` };
  let text = fs.readFileSync(file, 'utf8');
  for (const n of MASK) {
    text = text.split(n).join('Alex Morgan');
    const first = n.split(' ')[0];
    if (first && first.length > 2) text = text.split(first).join('Alex');
  }
  return JSON.parse(text);
};

const NOT_SET_UP_ADMIN = {
  settings: {}, user: { accountId: 'u1', displayName: 'Alex Morgan', timeZone: 'America/New_York' }, desks: [], suppliers: [],
  usage: { day: '2026-12-21', readings: 0 },
};
const FIXTURES = {
  'delivery:hero': { 'panel.load': cap('panel-hero') },
  'delivery:split': { 'panel.load': cap('panel-split'), 'panel.expediteDraft': cap('expedite-split') },
  'delivery:question': { 'panel.load': cap('panel-question') },
  'delivery:record': { 'panel.load': cap('panel-record') },
  'delivery:shipped': { 'panel.load': cap('panel-shipped') },
  'delivery:received': { 'panel.load': cap('panel-received') },
  'delivery:new': { 'panel.load': cap('panel-new') },
  'delivery:reliable': { 'panel.load': cap('panel-reliable') },
  'delivery:phone': { 'panel.load': cap('panel-phone') },
  'delivery:untracked': { 'panel.load': { tracked: false } },
  'queue:live': { 'queue.load': cap('queue') },
  'queue:not-set-up': { 'queue.load': { setup: false } },
  'admin:set-up': { 'admin.load': cap('admin') },
  'admin:not-set-up': { 'admin.load': NOT_SET_UP_ADMIN },
};

function bundle(screen) {
  const outfile = path.join(OUT, `${screen}.cjs`);
  execFileSync(ESBUILD, [path.join(APP, `src/frontend/${screen}.jsx`), '--bundle', '--platform=node', '--format=cjs',
    `--outfile=${outfile}`, '--log-level=warning', '--jsx=transform', '--define:process.env.NODE_ENV="production"'], { cwd: APP, stdio: ['ignore', 'inherit', 'inherit'] });
  return outfile;
}

const SKIP_PROPS = new Set(['children', 'xcss', 'testId', 'key', 'id', 'labelFor', 'name']);
function outline(node, depth = 0, lines = []) {
  if (!node) return lines;
  const pad = '  '.repeat(depth);
  if (node.type === 'String') { lines.push(`${pad}"${node.props?.text}"`); return lines; }
  const props = Object.entries(node.props || {})
    .filter(([k, v]) => !SKIP_PROPS.has(k) && typeof v !== 'function' && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : JSON.stringify(v)}`);
  const handlers = Object.entries(node.props || {}).filter(([, v]) => typeof v === 'function').map(([k]) => k);
  const label = node.type === 'Root' ? null : `${pad}<${node.type}${props.length ? ` ${props.join(' ')}` : ''}${handlers.length ? ` {${handlers.join(',')}}` : ''}>`;
  if (label) lines.push(label);
  for (const c of node.children || []) outline(c, label ? depth + 1 : depth, lines);
  return lines;
}
function findAll(node, pred, acc = []) {
  if (!node) return acc;
  if (pred(node)) acc.push(node);
  for (const c of node.children || []) findAll(c, pred, acc);
  return acc;
}
const textOf = (n) => findAll(n, (x) => x.type === 'String').map((x) => x.props.text).join('');

async function render(screen, caseName, fixture, clicks = []) {
  const docs = []; const raw = []; const errors = []; const invoked = [];
  globalThis.self = globalThis;
  globalThis.__bridge = {
    callBridge: async (cmd, data) => {
      if (cmd === 'reconcile') { raw.push(data.forgeDoc); docs.push(JSON.parse(JSON.stringify(data.forgeDoc))); return undefined; }
      if (cmd === 'onError') { errors.push(String(data?.error?.message || data?.error)); return undefined; }
      if (cmd === 'invoke') {
        invoked.push(data.functionKey);
        if (!(data.functionKey in fixture)) return { error: `no fixture for ${data.functionKey}` };
        return JSON.parse(JSON.stringify(fixture[data.functionKey]));
      }
      if (cmd === 'getContext') {
        return { extension: { issue: { key: 'SDL-15' }, project: { key: 'SDL' } }, moduleKey: screen, timezone: 'America/New_York', locale: 'en-US', accountId: 'user' };
      }
      return undefined;
    },
  };
  const file = path.join(OUT, `${screen}.cjs`);
  const require = createRequire(import.meta.url);
  delete require.cache[file];
  const origError = console.error;
  console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 400));
  const settle = async () => { for (let i = 0; i < 30; i += 1) await new Promise((r) => setTimeout(r, 10)); };
  try {
    require(file);
    await settle();
    for (const label of clicks) {
      const target = findAll(raw[raw.length - 1], (n) => ['Button', 'LoadingButton', 'Tab'].includes(n.type) && textOf(n) === label)[0];
      if (!target) { errors.push(`no button labelled "${label}"`); break; }
      const handler = target.props?.onClick;
      if (typeof handler !== 'function') { errors.push(`"${label}" has no onClick`); break; }
      await handler();
      await settle();
    }
  } catch (e) {
    errors.push(String(e?.stack || e).slice(0, 600));
  } finally {
    console.error = origError;
  }
  const doc = docs[docs.length - 1];
  const lines = outline(doc);
  const buttons = findAll(doc, (n) => ['Button', 'LoadingButton'].includes(n.type)).map((b) => textOf(b));
  const suffix = clicks.length ? `+${clicks.map((c) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-')).join('+')}` : '';
  fs.writeFileSync(path.join(OUT, `${screen}-${caseName}${suffix}.txt`), lines.join('\n'));
  fs.writeFileSync(path.join(OUT, `${screen}-${caseName}${suffix}.json`), JSON.stringify(doc || null));
  return { lines, errors, invoked, buttons, renders: docs.length };
}

const cmd = process.argv[2];
const clicks = process.argv.flatMap((a, i) => (process.argv[i - 1] === '--click' ? [a] : []));
const wanted = cmd && !cmd.startsWith('--') ? [cmd] : Object.keys(FIXTURES);
for (const s of new Set(wanted.map((w) => w.split(':')[0]))) bundle(s);
let failed = 0;
for (const w of wanted) {
  const [screen, caseName] = w.split(':');
  const r = await render(screen, caseName, FIXTURES[w], clicks);
  const ok = !r.errors.length && r.lines.length > 0;
  if (!ok) failed += 1;
  console.log(`${ok ? '✔' : '✘'} ${w}: ${r.renders} render(s), ${r.lines.length} lines, invoked ${[...new Set(r.invoked)].join(', ') || 'nothing'}; buttons: ${r.buttons.join(' | ')}`);
  for (const e of r.errors) console.log(`    error: ${e}`);
  if (process.argv.includes('--print')) console.log(r.lines.join('\n'));
}
process.exitCode = failed ? 1 : 0;
