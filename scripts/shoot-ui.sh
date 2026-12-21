#!/usr/bin/env bash
# One command for screenshots of every Arrivals screen, without a browser sign-in.
#   scripts/shoot-ui.sh
# Renders each screen with the real UI Kit code (scripts/render-ui.mjs) from payloads the app's own rules make out of the
# seeded orders (scripts/ui-fixtures.mjs), draws the tree with Atlaskit components and the real delivery timeline
# (tools/ui-preview), and screenshots it with headless Chrome into tools/ui-preview/shots/ (git-ignored).
set -euo pipefail
cd "$(dirname "$0")/.."
scripts/build-frame.sh > /dev/null
node scripts/render-ui.mjs
node scripts/render-ui.mjs delivery:4500018345 --click "Ask to expedite" > /dev/null
node scripts/render-ui.mjs delivery:4500018345 --click "Supplier" > /dev/null || true
cd tools/ui-preview
node shoot.mjs delivery-hero:350 delivery-4500018345:350 delivery-tour:900x700 "delivery-4500018345+ask-to-expedite:900x700" \
  queue-live:1160 queue-tour:1160x800 queue-empty:1160 queue-not-set-up:1160 admin-set-up:1160 admin-not-set-up:1160
echo "Screenshots: $(pwd)/shots/"
