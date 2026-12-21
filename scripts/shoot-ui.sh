#!/usr/bin/env bash
# One command for screenshots of every Arrivals screen, without a browser sign-in.
#   scripts/shoot-ui.sh             render from the last capture and screenshot
#   scripts/shoot-ui.sh --capture   first capture fresh resolver output from the demo site (scripts/capture-ui.sh)
# Renders each screen with the real UI Kit code (scripts/render-ui.mjs), draws the tree with Atlaskit components
# (tools/ui-preview) and screenshots it with headless Chrome. The admin's real name is masked.
# Screenshots go to tools/ui-preview/shots/ (git-ignored).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$HERE/.."
SP="$(cd "$(dirname "$0")/.." && pwd)/.dev"
[[ "${1:-}" == "--capture" ]] && "$HERE/capture-ui.sh"
if [ -s "$SP/admin.json" ]; then export ARRIVALS_MASK_NAMES="$(jq -r '.displayName // empty' "$SP/admin.json")"; fi
node "$HERE/render-ui.mjs"
node "$HERE/render-ui.mjs" delivery:split --click "Ask to expedite" > /dev/null
node "$HERE/render-ui.mjs" delivery:hero --click "Add a reply received elsewhere" > /dev/null
node "$HERE/render-ui.mjs" delivery:shipped --click "Mark received" > /dev/null
cd "$ROOT/tools/ui-preview"
node shoot.mjs \
  delivery-hero:400 delivery-split:400 delivery-question:400 delivery-record:400 delivery-shipped:400 \
  delivery-received:400 delivery-new:400 delivery-reliable:400 delivery-phone:400 delivery-untracked:400 \
  "delivery-split+ask-to-expedite:400x900" "delivery-hero+add-a-reply-received-elsewhere:400x900" "delivery-shipped+mark-received:400x900" \
  queue-live:1280 queue-not-set-up:1280 admin-set-up:1000 admin-not-set-up:1000
echo "Screenshots: $(pwd)/shots/"
