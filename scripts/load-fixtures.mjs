// Bundles ui-fixtures.mjs first: the app imports JSON the way Forge's bundler allows and plain Node doesn't.
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export async function loadFixtures(today) {
  const out = path.join(ROOT, `.dev/ui/fixtures-${process.pid}.mjs`);
  execFileSync(path.join(ROOT, 'tools/ui-preview/node_modules/.bin/esbuild'), [path.join(ROOT, 'scripts/ui-fixtures.mjs'), '--bundle', '--platform=node', '--format=esm', `--outfile=${out}`, '--log-level=error']);
  const { fixtures } = await import(out);
  const { unlinkSync } = await import('node:fs');
  unlinkSync(out);
  return fixtures(today);
}
