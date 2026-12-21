#!/usr/bin/env bash
# Writes app/manifest.prod.yml: the development manifest without the three test web triggers
# (dev-run, dev-probe, dev-eval) and their functions, then checks the result.
#   scripts/prod-manifest.sh            write and check
#   scripts/prod-manifest.sh --deploy   also deploy it to the production environment
#                                       (swaps manifest.yml for the deploy, then restores it)
set -euo pipefail
APP="$(cd "$(dirname "$0")/../app" && pwd)"
python3 - "$APP/manifest.yml" "$APP/manifest.prod.yml" <<'PY'
import sys, re
src, dst = sys.argv[1], sys.argv[2]
lines = open(src).read().split('\n')
dev_functions = {'probe', 'evalCase', 'devRun'}
out, i = [], 0
while i < len(lines):
    line = lines[i]
    # Drop the whole "  webtrigger:" block (until the next module at the same indent).
    if line == '  webtrigger:':
        i += 1
        while i < len(lines) and (lines[i].startswith('    ') or lines[i] == ''):
            i += 1
        continue
    # Drop "    - key: <dev function>" plus its indented properties.
    m = re.match(r'^    - key: (\S+)$', line)
    if m and m.group(1) in dev_functions:
        i += 1
        while i < len(lines) and lines[i].startswith('      '):
            i += 1
        continue
    out.append(line)
    i += 1
text = '\n'.join(out)
problems = [w for w in ('webtrigger', 'dev-run', 'dev-probe', 'dev-eval', 'index.probe', 'index.evalCase', 'index.devRun') if w in text]
if problems:
    sys.exit(f'production manifest still mentions: {problems}')
open(dst, 'w').write(text)
print(f'wrote {dst}: {len(lines) - len(out)} lines removed, no web triggers')
PY
if [ "${1:-}" = "--deploy" ]; then
  cd "$APP"
  cp manifest.yml manifest.dev.yml.bak
  trap 'mv -f "$APP/manifest.dev.yml.bak" "$APP/manifest.yml"' EXIT
  cp manifest.prod.yml manifest.yml
  forge lint
  forge deploy --non-interactive -e production
fi
