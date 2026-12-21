#!/usr/bin/env bash
# Bundles the delivery timeline shown in <Frame> into app/static/timeline/timeline.js (committed, so a deploy needs no extra step).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
"$ROOT/tools/ui-preview/node_modules/.bin/esbuild" "$ROOT/app/src/frame/timeline.js" --bundle --minify --format=iife --platform=browser --target=es2020 \
  '--define:process.env.NODE_ENV="production"' --log-level=warning --outfile="$ROOT/app/static/timeline/timeline.js"
ls -l "$ROOT/app/static/timeline/timeline.js"
