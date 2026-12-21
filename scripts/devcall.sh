#!/usr/bin/env bash
# Calls a development web trigger of the app with the dev token header. Output is redacted.
# Usage: scripts/devcall.sh <url-file> '<json-body>'
set -euo pipefail
SP="$(cd "$(dirname "$0")/.." && pwd)/.dev"
set -a; source "${ARRIVALS_ENV:-$(cd "$(dirname "$0")/../../.." && pwd)/codegeist-context/.env}"; set +a
HOST="${FORGE_TEST_SITE#https://}"; HOST="${HOST%/}"; LOCAL="${FORGE_EMAIL%@*}"; DOMAIN="${FORGE_EMAIL#*@}"
curl -sS -X POST -H 'Content-Type: application/json' -H "x-arrivals-dev-token: $(cat $SP/dev_token)" --data "$2" "$(cat "$1")" \
 | sed -E -e "s/${HOST//./\\.}/<site>/g" -e "s/${LOCAL//./\\.}(\\+[A-Za-z0-9._-]*)?@${DOMAIN//./\\.}/<forge-email\\1>/g" -e "s/${DOMAIN//./\\.}/<email-domain>/g"
