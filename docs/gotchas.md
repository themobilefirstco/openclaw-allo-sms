# Gotchas - Things That Will Trip You Up

## 1. Auth Header Has No "Bearer" Prefix

```bash
# WRONG
curl -H "Authorization: Bearer abc123" ...

# RIGHT
curl -H "Authorization: abc123" ...
```

The Allo API uses a raw API key in the Authorization header. No "Bearer" prefix.

## 2. NUMBER_NOT_SMS_ENABLED

Your Allo number exists but SMS isn't enabled on the API side. Go to the Allo dashboard and verify:
- The number has SMS capability
- Your API key has `SMS_SEND` scope

This is a common issue with newly assigned numbers.

## 3. Country Mismatch

US numbers can ONLY text US numbers. French numbers can ONLY text French numbers.

```
FROM: +13055635112 (US) -> TO: +33612345678 (FR) = ERROR: TO_NUMBER_COUNTRY_MISMATCH
```

For international SMS, you need a number in the target country.

## 4. France Uses sender_id, Not from

```json
// US - uses "from" (phone number)
{"from": "+13055635112", "to": "+13051234567", "message": "Hello"}

// France - uses "sender_id" (alphanumeric)
{"sender_id": "MyCompany", "to": "+33612345678", "message": "Bonjour"}
```

The sender_id must be verified by Allo support (takes 1-5 business days). You can't send SMS from a +33 mobile number via the API.

## 5. No Phone Filter on Contacts Search

`GET /v1/api/contacts` only supports pagination, NOT phone/email search. To find a contact by phone number, use the Calls endpoint:

```bash
curl -H "Authorization: KEY" \
  "https://api.withallo.com/v1/api/calls?allo_number=%2B13055635112&contact_number=%2B1THEIR_NUMBER&size=1"
```

## 6. Rate Limit: 1000 Requests/Day

After 1000 requests, you get `API_KEY_QUOTA_EXCEEDED` (429). The limit resets daily. Don't waste requests on retries.

## 7. Docker Port Exposure

The webhook relay runs inside the container. If you use Docker, expose the relay port:

```yaml
# docker-compose.yml
ports:
  - "3100:3100"  # Webhook relay
```

Without this, external webhook calls can't reach the relay.

## 8. OpenClaw Model Names

If using OpenClaw, model names are version-specific:
- `anthropic/claude-sonnet-4-6` (correct)
- `anthropic/claude-sonnet-4-5` (will error: "model not allowed")

## 9. OpenClaw Streaming Values

In openclaw.json, the `streaming` field accepts:
- `true`, `false`, `"off"`, `"partial"`, `"block"`, `"progress"`
- `"none"` is INVALID and will break config reload

## 10. Webhook Payload Field Names

Allo webhooks sometimes use camelCase and sometimes snake_case for the same field. Handle both:

```javascript
const fromNum = data.from_number || data.fromNumber;
const toNum = data.to_number || data.toNumber;
const sentAt = data.sent_at || data.sentAt;
```

## 11. France SMS Compliance

- Marketing SMS restricted to weekdays 08:00-20:00
- Must include opt-out: "STOP au 36179"
- Sender ID setup takes 1-5 business days (alphanumeric) or 2-4 months (short codes)

## 12. Message Length

SMS messages must be 1-1000 characters. Exceeding 1000 returns `INVALID_LENGTH`.
