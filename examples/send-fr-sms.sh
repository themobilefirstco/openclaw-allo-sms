#!/usr/bin/env bash
# Send a French SMS via Allo API (requires verified sender_id)
# Usage: ALLO_API_KEY=xxx ./send-fr-sms.sh

curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: ${ALLO_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "sender_id": "Allo",
    "to": "+33612345678",
    "message": "Bonjour, ceci est un test depuis Allo!"
  }'
