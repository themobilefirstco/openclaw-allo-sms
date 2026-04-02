#!/usr/bin/env bash
# Register an Allo webhook for SMS and call notifications
# Usage: ALLO_API_KEY=xxx ./register-webhook.sh

ALLO_NUMBER="${1:-+13055635112}"
WEBHOOK_URL="${2:-http://YOUR_SERVER:3100/webhook}"

curl -X POST "https://api.withallo.com/v1/api/webhooks" \
  -H "Authorization: ${ALLO_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "{
    \"allo_number\": \"${ALLO_NUMBER}\",
    \"url\": \"${WEBHOOK_URL}\",
    \"topics\": [\"SMS_RECEIVED\", \"CALL_RECEIVED\"],
    \"enabled\": true
  }"
