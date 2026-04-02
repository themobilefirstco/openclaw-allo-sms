#!/usr/bin/env bash
# Send SMS via Allo API
# Usage: ALLO_API_KEY=xxx ./send-sms.sh "+1FROM" "+1TO" "message text"
set -euo pipefail

FROM="${1:?Usage: send-sms.sh <from_number> <to_number> <message>}"
TO="${2:?Usage: send-sms.sh <from_number> <to_number> <message>}"
MESSAGE="${3:?Usage: send-sms.sh <from_number> <to_number> <message>}"

if [ -z "${ALLO_API_KEY:-}" ]; then
  echo "ERROR: ALLO_API_KEY not set" >&2
  echo "Get your API key from the Allo dashboard" >&2
  exit 1
fi

# Note: Auth header is just the key, NO "Bearer" prefix
curl -s -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: ${ALLO_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "$(jq -n --arg from "$FROM" --arg to "$TO" --arg msg "$MESSAGE" \
    '{from: $from, to: $to, message: $msg}')"
