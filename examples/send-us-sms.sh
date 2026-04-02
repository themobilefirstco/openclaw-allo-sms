#!/usr/bin/env bash
# Send a US SMS via Allo API
# Usage: ALLO_API_KEY=xxx ./send-us-sms.sh

curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: ${ALLO_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "from": "+13055635112",
    "to": "+13051234567",
    "message": "Hey, this is a test from Allo!"
  }'
