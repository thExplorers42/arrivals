#!/usr/bin/env bash
# Tiny REST helper for the shared demo site. Reads credentials from the context-pack .env
# at call time; never prints them, and redacts the site host from all output.
# Usage: scripts/site.sh METHOD /rest/path [json-body]
set -euo pipefail
set -a; source /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env; set +a
METHOD="$1"; PATH_="$2"; BODY="${3:-}"
HOST="${FORGE_TEST_SITE#https://}"; HOST="${HOST%/}"
URL="https://${HOST}${PATH_}"
LOCAL="${FORGE_EMAIL%@*}"; DOMAIN="${FORGE_EMAIL#*@}"
if [ -n "$BODY" ]; then
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' -H 'Content-Type: application/json' --data "$BODY" "$URL"
else
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' "$URL"
fi | sed -E -e "s/${HOST//./\\.}/<site>/g" -e "s/${LOCAL//./\\.}(\\+[A-Za-z0-9._-]*)?@${DOMAIN//./\\.}/<forge-email\\1>/g" -e "s/${DOMAIN//./\\.}/<email-domain>/g"
