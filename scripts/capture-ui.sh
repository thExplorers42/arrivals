#!/usr/bin/env bash
# Saves what each screen's load resolver returns on the demo site (real data, through the dev-run trigger)
# into .dev/ui/captures/, for scripts/render-ui.mjs. Panels are picked by PO number, so this survives a
# sample reset. Output is already redacted by dev.sh (site host and email).
#   scripts/capture-ui.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../.dev/ui/captures"
mkdir -p "$OUT"
"$HERE/dev.sh" '{"op":"queue"}' '.out' > "$OUT/queue.json"
"$HERE/dev.sh" '{"op":"admin"}' '.out' > "$OUT/admin.json"
panel() { # name po-number
  local key; key=$(jq -r --arg po "$2" '[.rows[] | select(.po == $po) | .key][0] // empty' "$OUT/queue.json")
  if [ -z "$key" ]; then echo "  no request for PO $2"; return; fi
  "$HERE/dev.sh" "{\"op\":\"panel\",\"issueKey\":\"$key\"}" '.out' > "$OUT/panel-$1.json"
  echo "  panel-$1 <- $key"
}
panel hero 4500018342
panel split 4500018345
key=$(jq -r '[.rows[] | select(.po == "4500018345") | .key][0] // empty' "$OUT/queue.json")
[ -n "$key" ] && "$HERE/dev.sh" "{\"op\":\"expediteDraft\",\"issueKey\":\"$key\"}" '.out' > "$OUT/expedite-split.json"
panel question 4500018388
panel record 4500018371
panel shipped 4500018366
panel received 4500018415
panel new 4500018410
panel reliable 4500018350
panel phone 4500018391
echo "Captured to $(cd "$OUT" && pwd)"
