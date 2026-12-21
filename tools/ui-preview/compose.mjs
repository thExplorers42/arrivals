// Lays real screenshots out as gallery images and covers personal names. Usage: node compose.mjs spec.json
// spec: [{ out, width, height, kicker, title, text, layout: "side"|"top"|"plain", img, crop: [x,y,w,h] (pixels), masks: [[x,y,w,h]] (pixels of the source) }]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const { chromium } = createRequire(path.join(HERE, 'package.json'))('playwright-core');
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const css = `body{margin:0;background:#f7f8fa;font-family:-apple-system,"Helvetica Neue",sans-serif;color:#172b4d}
.k{font-weight:700;letter-spacing:.12em;font-size:21px;color:#0c66e4;text-transform:uppercase}
h1{font-size:46px;line-height:1.14;margin:12px 0 10px;letter-spacing:-.01em}p{font-size:24px;line-height:1.45;margin:0;color:#44546f}
.card{position:relative;overflow:hidden;border-radius:14px;box-shadow:0 0 1px #091e424f,0 8px 24px #091e4224;background:#fff}
.side{display:flex;gap:56px;padding:56px;align-items:flex-start}.side .t{width:440px;flex:none}.top{padding:48px 56px}.top .card{margin-top:28px}`;
for (const s of spec) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.layout === 'plain' ? 1 : 1 });
  const [x, y, w, h] = s.crop;
  const room = s.layout === 'plain' ? s.width : s.layout === 'side' ? s.width - 112 - 440 - 56 : s.width - 112;
  const headRoom = s.layout === 'plain' ? s.height : s.layout === 'side' ? s.height - 112 : s.height - (s.head || 250);
  const k = Math.min(room / w, s.layout === 'plain' ? Infinity : headRoom / h);
  const buf = fs.readFileSync(s.img);
  const iw = buf.readUInt32BE(16);
  const img = `<img src="data:image/png;base64,${buf.toString('base64')}" style="position:absolute;left:${-x * k}px;top:${-y * k}px;width:${iw * k}px">`;
  const masks = (s.masks || []).map((m) => `<div style="position:absolute;left:${(m[0] - x) * k}px;top:${(m[1] - y) * k}px;width:${m[2] * k}px;height:${m[3] * k}px;border-radius:4px;background:#c1c7d0"></div>`).join('');
  const card = `<div class="card" style="width:${w * k}px;height:${h * k}px${s.layout === 'plain' ? ';border-radius:0;box-shadow:none' : ''}">${img}${masks}</div>`;
  const head = `<div class="t"><div class="k">${s.kicker || ''}</div><h1>${s.title || ''}</h1><p>${s.text || ''}</p></div>`;
  await page.setContent(`<style>${css}</style>${s.layout === 'plain' ? card : `<div class="${s.layout}">${head}${card}</div>`}`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: s.out });
  await page.close();
  console.log(s.out);
}
await browser.close();
