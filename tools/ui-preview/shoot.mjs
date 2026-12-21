// Screenshots of the app's screens drawn with Atlaskit components (host.jsx), at given widths.
//   node shoot.mjs panel-golden:700,460 filings-open:1180 "filings-open+review-row:1280x900"
// Reads .dev/ui/<state>.json (written by scripts/render-ui.mjs); writes shots/<state>@<width>.png (git-ignored).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const UI = path.resolve(HERE, '../../.dev/ui');
const SHOTS = path.join(HERE, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const require = createRequire(path.join(HERE, 'package.json'));
const { chromium } = require('playwright-core');

const bundle = path.join(HERE, 'bundle.js');
execFileSync(path.join(HERE, 'node_modules/.bin/esbuild'), [path.join(HERE, 'host.jsx'), '--bundle', '--format=iife', '--platform=browser',
  `--outfile=${bundle}`, '--define:process.env.NODE_ENV="production"', '--log-level=error', '--jsx=automatic', '--loader:.js=jsx'], { cwd: HERE, stdio: 'inherit' });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const arg of process.argv.slice(2)) {
    const [state, sizes] = arg.split(':');
    const doc = JSON.parse(fs.readFileSync(path.join(UI, `${state}.json`), 'utf8'));
    for (const size of (sizes || '700').split(',')) {
      const [w, h] = size.split('x').map(Number);
      const page = await browser.newPage({ viewport: { width: w + 32, height: h || 900 }, deviceScaleFactor: 2 });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
      await page.setContent(`<!doctype html><html data-color-mode="light" data-theme="light:light spacing:spacing typography:typography shape:shape"><head><meta charset="utf-8"></head><body><div id="root" style="width:${w}px;padding:16px;box-sizing:content-box"></div></body></html>`);
      await page.evaluate((d) => { window.__DOC__ = d; }, doc);
      await page.addStyleTag({ path: bundle.replace(/\.js$/, '.css') });
      await page.addScriptTag({ path: bundle });
      await page.waitForTimeout(1200);
      const unmapped = await page.evaluate(() => [...document.querySelectorAll('[title^="unmapped"]')].map((e) => e.title));
      const file = path.join(SHOTS, `${state}@${size}.png`);
      await page.screenshot({ path: file, fullPage: !h });
      console.log(`${errors.length ? '✘' : '✔'} ${state}@${size}${unmapped.length ? ` unmapped: ${[...new Set(unmapped)].join(', ')}` : ''}${errors.length ? ` errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
