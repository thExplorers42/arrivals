// Draws every Arrivals visual from the app's own tokens (tokens.json; rules in submission/THEME.md).
//   node tools/theme/render.mjs                    rewrite the .mmd files and the same diagrams in the Markdown files
//   MODULES=<node_modules> node tools/theme/render.mjs   also draw the images (needs puppeteer-core and mermaid there, and Chrome)
// The .mmd files are the source. A Markdown block with the same arrows gets the same body, so the copies can't drift.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const at = (f) => path.join(ROOT, f);
const T = JSON.parse(fs.readFileSync(path.join(HERE, 'tokens.json'), 'utf8'));

// Mermaid drops a theme value that contains a hyphen, so the font list has no "sans-serif".
const themeVariables = {
  fontFamily: T.font, background: T.surface,
  primaryColor: T.surface, primaryTextColor: T.text, primaryBorderColor: T.line,
  secondaryColor: T.app[0], secondaryTextColor: T.text, secondaryBorderColor: T.app[1],
  tertiaryColor: T.sunken, tertiaryTextColor: T.text, tertiaryBorderColor: T.border,
  lineColor: T.line, textColor: T.text, edgeLabelBackground: T.surface, titleColor: T.subtle,
  clusterBkg: T.sunken, clusterBorder: T.border,
  actorBkg: T.app[0], actorBorder: T.app[1], actorTextColor: T.text, actorLineColor: T.line,
  signalColor: T.line, signalTextColor: T.subtlest, sequenceNumberColor: T.surface,
  useGradient: false, dropShadow: 'none',
  labelBoxBkgColor: T.surface, labelBoxBorderColor: T.line, labelTextColor: T.text, loopTextColor: T.subtlest,
};
// Which box wears which colour. The meanings are the panel's: purple = Needs you, green = On track, blue = Arrivals at work.
const WEARS = {
  'user-flow': { app: 'ask,read', needsYou: 'you,decide', onTrack: 'follow', plain: 'report,reply,planner' },
  architecture: { app: 'resolvers,triggers,llm,engine,store,actions', needsYou: 'mine', plain: 'buyer,supplier,planner,erp,screens,req,rovo' },
  'reply-sequence': {},
};
const kindOf = (f) => path.basename(f, '.mmd').replace('diagram-', '');
function build(kind, raw) {
  const init = raw.match(/^%%\{init: (.*)\}%%$/m);
  const old = init ? JSON.parse(init[1]) : {};
  const body = raw.split('\n').filter((l) => !/^%%\{init|^\s*(classDef|class|style) /.test(l)).join('\n').trimEnd();
  const next = { theme: 'base', themeVariables: { ...themeVariables, fontSize: old.themeVariables?.fontSize || '16px' } };
  if (old.flowchart) next.flowchart = old.flowchart;
  const lines = Object.entries(WEARS[kind]).flatMap(([c, ids]) => [`    classDef ${c} fill:${T[c][0]},stroke:${T[c][1]},color:${T[c][2]},rx:6,ry:6`, `    class ${ids} ${c}`]);
  return [`%%{init: ${JSON.stringify(next)}}%%`, body, ...(lines.length ? ['', ...lines] : [])].join('\n') + '\n';
}
const arrows = (t) => t.split('\n').filter((l) => /-->|->>|-\.|<--/.test(l)).map((l) => l.trim()).join('|');
const mmd = ['submission/diagrams', 'submission/devpost'].flatMap((d) => fs.readdirSync(at(d)).filter((f) => f.endsWith('.mmd')).map((f) => `${d}/${f}`));
const source = new Map();
for (const f of mmd) {
  const text = build(kindOf(f), fs.readFileSync(at(f), 'utf8'));
  fs.writeFileSync(at(f), text);
  if (f.includes('/diagrams/')) source.set(arrows(text), text);
}
for (const md of ['README.md', 'submission/ARCHITECTURE.md', 'submission/DEVPOST.md']) {
  fs.writeFileSync(at(md), fs.readFileSync(at(md), 'utf8').replace(/```mermaid\n([\s\S]*?)```/g, (_, b) => {
    const text = source.get(arrows(b));
    if (!text) throw new Error(`${md}: a diagram has no .mmd source`);
    return '```mermaid\n' + text + '```';
  }));
}
console.log(`${mmd.length} sources and 3 Markdown files updated`);

if (process.env.MODULES) {
  const require = createRequire(path.join(path.resolve(process.env.MODULES), 'x.js'));
  const puppeteer = require('puppeteer-core');
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--allow-file-access-from-files'] });
  try {
    const only = process.env.ONLY ? new RegExp(process.env.ONLY) : /./;
    const open = async (hash, width, height, scale) => {
      const page = await browser.newPage();
      await page.setViewport({ width, height, deviceScaleFactor: scale });
      await page.goto(`file://${path.join(HERE, 'frames.html')}#${hash}`);
      await page.evaluate(async () => { await Promise.all([400, 653].map((w) => document.fonts.load(`${w} 16px "Atlassian Sans"`))); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
      return page;
    };
    for (const f of mmd.filter((x) => only.test(x))) {
      const page = await open('blank', 2400, 1200, 1);
      await page.addScriptTag({ path: require.resolve('mermaid/dist/mermaid.min.js') });
      const size = await page.evaluate(async (code) => {
        mermaid.initialize({ startOnLoad: false });
        const { svg } = await mermaid.render('d', code);
        document.body.innerHTML = `<div id="out" style="display:inline-block;padding:24px;background:#fff">${svg}</div>`;
        const s = document.querySelector('#out svg'); const b = s.viewBox.baseVal;
        s.style.maxWidth = 'none'; s.setAttribute('width', b.width); s.setAttribute('height', b.height);
        // In the PNGs only: lines pass behind group titles and message text instead of through them.
        for (const l of s.querySelectorAll('.cluster-label')) { const c = l.closest('.cluster'); const r = c.getCTM(), g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          const p = s.querySelector('.root').getCTM().inverse().multiply(r); g.setAttribute('transform', `matrix(${p.a},${p.b},${p.c},${p.d},${p.e},${p.f})`); g.setAttribute('class', 'cluster'); g.append(l); s.querySelector('.root').append(g); }
        s.insertAdjacentHTML('beforeend', '<style>.cluster-label div{background:#F8F8F8;position:relative;top:5px}.cluster-label foreignObject{overflow:visible}.messageText,.loopText,.loopText tspan{paint-order:stroke;stroke:#fff!important;stroke-width:6px!important}</style>');
        window.svgText = svg; return { w: b.width + 48, h: b.height + 48 };
      }, fs.readFileSync(at(f), 'utf8'));
      const width = f.includes('/devpost/') ? 1568 : 2400;
      await page.setViewport({ width: Math.ceil(size.w), height: Math.ceil(size.h), deviceScaleFactor: width / size.w });
      await (await page.$('#out')).screenshot({ path: at(f.replace('.mmd', '.png')) });
      if (f.includes('/diagrams/')) fs.writeFileSync(at(f.replace('.mmd', '.svg')), await page.evaluate(() => window.svgText));
      console.log('drew', f.replace('.mmd', '.png'), Math.round(size.w), 'x', Math.round(size.h));
      await page.close();
    }
    for (const [hash, out, w, h] of [
      ['card-end', 'submission/cards/end.png', 1920, 1080], ['card-how', 'submission/cards/architecture.png', 1920, 1080],
      ['thumb', 'submission/devpost/devpost-thumbnail.png', 1500, 1000], ['thumb', 'submission/devpost/youtube-thumbnail.jpg', 1280, 720],
      ['g1', 'submission/devpost/gallery-1-hand-off.png', 1400, 0], ['g2', 'submission/devpost/gallery-2-why.png', 1400, 0], ['g3', 'submission/devpost/gallery-3-list.png', 1400, 0],
      ['g4', 'submission/devpost/gallery-4-rovo.png', 1400, 0], ['g5', 'submission/devpost/gallery-5-setup.png', 1400, 0], ['g6', 'submission/devpost/gallery-6-mcp.png', 1400, 0],
    ].filter((x) => only.test(x[1]))) {
      const page = await open(hash, w, h || 900, 1);
      const opt = { path: at(out), ...(out.endsWith('.jpg') ? { type: 'jpeg', quality: 92 } : {}) };
      await (await page.$(`#${hash}`)).screenshot(opt);
      console.log('drew', out);
      await page.close();
    }
  } finally { await browser.close(); }
}
