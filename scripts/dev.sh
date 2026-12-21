#!/usr/bin/env bash
# Drives the development "dev-run" web trigger as the site admin (setup, agent steps, replies,
# decisions, panel/queue views, Rovo actions). The admin identity and, for emailMode "mine",
# the plus-addressing base are merged in here so they never appear on the command line.
# Usage: scripts/dev.sh '<json>' [jq-filter]
#   scripts/dev.sh '{"op":"panel","issueKey":"SDL-5"}' '.out.headline'
set -euo pipefail
SP=/private/tmp/claude-501/-Users-saurabh-Documents-a-code-noindex-hackathons-codegeist/5b4a25c2-84ef-4e6c-88c8-f288e8f9d75c/scratchpad
DIR=$(cd "$(dirname "$0")" && pwd)
set -a; source /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env; set +a
HOST="${FORGE_TEST_SITE#https://}"; HOST="${HOST%/}"
if [ ! -s "$SP/admin.json" ]; then
  curl -sS -u "$FORGE_EMAIL:$FORGE_API_TOKEN" "https://$HOST/rest/api/3/myself" | jq '{accountId, displayName, timeZone}' > "$SP/admin.json"
fi
BODY=$(jq -c --slurpfile a "$SP/admin.json" --arg own "$FORGE_EMAIL" '. + {admin: $a[0]} | if .emailMode == "mine" then . + {ownEmail: $own} else . end' <<< "$1")
"$DIR/devcall.sh" "$SP/run_url.txt" "$BODY" | jq -c "${2:-.}"
