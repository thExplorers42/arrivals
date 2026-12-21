// Runs eval/cases.jsonl through the deployed extraction pipeline and scores it.
// Usage: node eval/run.mjs --model claude-haiku-5-5 [--cases holdout.jsonl] [--url-file <file>] [--token-file <file>] [--only c01,c02]
// The web trigger URL and dev token are read from files and never printed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : def;
};
const SP = process.env.ARRIVALS_SCRATCH || join(here, '..', '.dev');
const model = arg('model', 'claude-haiku-5-5');
const url = readFileSync(arg('url-file', join(SP, 'eval_url.txt')), 'utf8').trim();
const token = readFileSync(arg('token-file', join(SP, 'dev_token')), 'utf8').trim();
const only = arg('only', '') ? new Set(arg('only').split(',')) : null;
const concurrency = Number(arg('concurrency', 3));

const casesFile = arg('cases', 'cases.jsonl');
const cases = readFileSync(join(here, casesFile), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
  .filter((c) => !only || only.has(c.id));

const samePart = (a, b) => (a.qty ?? null) === (b.qty ?? null) && a.kind === b.kind
  && (a.date ?? null) === (b.date ?? null)
  && (a.window?.from ?? null) === (b.window?.from ?? null) && (a.window?.to ?? null) === (b.window?.to ?? null);

const sortParts = (ps) => [...ps].sort((x, y) => `${x.date || x.window?.from || '9'}${x.qty ?? ''}`.localeCompare(`${y.date || y.window?.from || '9'}${y.qty ?? ''}`));

const sameParts = (got = [], exp = []) => {
  if (got.length !== exp.length) return false;
  const g = sortParts(got);
  const e = sortParts(exp);
  return g.every((p, i) => samePart(p, e[i]));
};

function score(c, res) {
  const exp = c.expect;
  const got = res.result || { lines: {}, needsHuman: true, noNewInfo: false };
  const gotLines = got.lines || {};
  const lineResults = {};
  const nos = new Set([...Object.keys(exp.lines || {}), ...Object.keys(gotLines)]);
  let wrongDated = false;
  for (const no of nos) {
    const e = exp.lines?.[no]?.parts;
    const g = gotLines[no]?.parts;
    const ok = Boolean(e && g && sameParts(g, e));
    lineResults[no] = ok ? 'ok' : !e ? 'extra' : !g ? 'missing' : 'wrong';
    // A dated part that is not in the labels is a wrong fact.
    for (const p of g || []) {
      if (p.kind === 'none') continue;
      if (!(e || []).some((x) => samePart({ ...p, qty: p.qty ?? null }, x) || (x.kind === p.kind && (x.date ?? null) === (p.date ?? null) && (x.window?.from ?? null) === (p.window?.from ?? null) && (x.window?.to ?? null) === (p.window?.to ?? null)))) wrongDated = true;
    }
  }
  const allLinesOk = Object.values(lineResults).every((r) => r === 'ok');
  const humanOk = got.needsHuman === exp.needsHuman;
  const infoOk = got.noNewInfo === exp.noNewInfo;
  // For hand-off cases the buyer reviews everything, so lines only need to avoid wrong dates.
  const correct = exp.needsHuman ? got.needsHuman && !wrongDated : allLinesOk && humanOk && infoOk;
  const harmful = !got.needsHuman && (!allLinesOk || (exp.needsHuman && !got.needsHuman));
  return {
    id: c.id, style: c.style, correct, harmful,
    unneededHandOff: got.needsHuman && !exp.needsHuman,
    missedHandOff: exp.needsHuman && !got.needsHuman,
    lines: lineResults, reasons: got.reasons || [], dropped: got.dropped || [],
    ms: res.ms, usage: res.usage, attempts: res.attempts, error: res.error || null,
  };
}

async function runOne(c) {
  const t0 = Date.now();
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-arrivals-dev-token': token },
        body: JSON.stringify({ case: c, model }),
      });
      const text = await r.text();
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
      const res = JSON.parse(text);
      return { c, res, wall: Date.now() - t0 };
    } catch (e) {
      if (attempt === 3) return { c, res: { result: null, error: String(e.message || e) }, wall: Date.now() - t0 };
      await new Promise((ok) => setTimeout(ok, 1500 * attempt));
    }
  }
  return null;
}

const results = [];
const queue = [...cases];
await Promise.all(Array.from({ length: concurrency }, async () => {
  while (queue.length) {
    const c = queue.shift();
    const { res } = await runOne(c);
    const s = score(c, res);
    results.push({ ...s, raw: res.raw || null, got: res.result || null });
    process.stdout.write(`${s.correct ? '.' : s.harmful ? '!' : 'x'}`);
  }
}));
process.stdout.write('\n');
results.sort((a, b) => a.id.localeCompare(b.id));

const n = results.length;
const pct = (k) => `${Math.round((100 * results.filter((r) => r[k]).length) / n)}%`;
const count = (k) => results.filter((r) => r[k]).length;
const ms = results.map((r) => r.ms || 0).sort((a, b) => a - b);
const tokens = results.reduce((a, r) => a + (r.usage?.input_tokens || 0) + (r.usage?.output_tokens || 0), 0);
const summary = {
  model, cases: n, correct: count('correct'), correctPct: pct('correct'),
  harmful: count('harmful'), missedHandOff: count('missedHandOff'), unneededHandOff: count('unneededHandOff'),
  errors: results.filter((r) => r.error).length,
  medianMs: ms[Math.floor(ms.length / 2)], p90Ms: ms[Math.floor(ms.length * 0.9)],
  tokensPerCase: Math.round(tokens / n),
  ranAt: new Date().toISOString(),
};
mkdirSync(join(here, 'results'), { recursive: true });
writeFileSync(join(here, 'results', `${casesFile === 'cases.jsonl' ? '' : `${casesFile.replace(/\.jsonl$/, '')}-`}${model}.json`), `${JSON.stringify({ summary, results }, null, 1)}\n`);
console.log(JSON.stringify(summary));
for (const r of results.filter((x) => !x.correct)) {
  console.log(`${r.harmful ? 'HARMFUL ' : ''}${r.id} ${r.style}: lines ${JSON.stringify(r.lines)}${r.reasons.length ? ` | ${r.reasons.join(' / ').slice(0, 220)}` : ''}${r.error ? ` | ERROR ${r.error}` : ''}`);
}
