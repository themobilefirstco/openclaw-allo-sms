# OpenClaw Allo SMS Skill

An OpenClaw skill for sending and receiving SMS via the [Allo API](https://help.withallo.com/en/api-reference/introduction). Built for AI agents that need to text prospects, customers, or leads through Allo business phone numbers.

## What It Does

- Send SMS to US numbers (from your Allo number)
- Send SMS to French numbers (via verified Sender ID)
- Receive inbound SMS via webhooks
- Look up contacts and conversation history
- Handle call notifications

## Quick Start

### 1. Install the skill

Copy `SKILL.md` to your OpenClaw workspace:
```bash
cp SKILL.md /data/.openclaw/workspace/skills/allo-sms/SKILL.md
```

### 2. Set your API key

```bash
echo "ALLO_API_KEY=your_allo_api_key" >> /path/to/.env
```

Get your API key from the Allo dashboard. Required scopes: `SMS_SEND`, `CONTACTS_READ`, `CONVERSATIONS_READ`, `WEBHOOKS_READ_WRITE`.

### 3. Send your first SMS

```bash
curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"from": "+1YOUR_ALLO_NUMBER", "to": "+1RECIPIENT", "message": "Hello from Allo!"}'
```

### 4. Receive inbound SMS

Set up the webhook relay to forward Allo webhooks to OpenClaw:

```bash
node scripts/webhook-relay.mjs
```

Register the webhook with Allo:
```bash
curl -X POST "https://api.withallo.com/v1/api/webhooks" \
  -H "Authorization: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "allo_number": "+1YOUR_NUMBER",
    "url": "http://YOUR_SERVER:3100/webhook",
    "topics": ["SMS_RECEIVED", "CALL_RECEIVED"],
    "enabled": true
  }'
```

## Gotchas (Read This First!)

Things that WILL trip you up if you skip this section:

### Authentication
The auth header is `Authorization: API_KEY` with **NO "Bearer" prefix**. Just the raw key.

```
WRONG: Authorization: Bearer abc123
RIGHT: Authorization: abc123
```

### NUMBER_NOT_SMS_ENABLED
If you get this error, your Allo number doesn't have SMS enabled on the API side. Check the Allo dashboard and ensure the number has SMS capability. This is different from the number existing - it needs specific SMS scope.

### Country Mismatch
US numbers (+1) can ONLY text US numbers. French numbers (+33) can ONLY text French numbers. You'll get `TO_NUMBER_COUNTRY_MISMATCH` if you try cross-country.

### France SMS is Different
France doesn't use `from` (phone number). It uses `sender_id` (alphanumeric, like "MyCompany"). The sender_id must be verified by the Allo team (1-5 business days).

```json
// US SMS
{"from": "+13055635112", "to": "+13051234567", "message": "Hello"}

// France SMS
{"sender_id": "MyCompany", "to": "+33612345678", "message": "Bonjour"}
```

### No Phone Search on Contacts
`GET /v1/api/contacts` has NO phone number filter. To find a contact by phone, use the Calls endpoint instead:
```
GET /v1/api/calls?allo_number=+1YOUR_NUMBER&contact_number=+1THEIR_NUMBER&size=1
```

### Rate Limit
1000 requests/day. If you hit 429 (`API_KEY_QUOTA_EXCEEDED`), wait and retry. Don't burn through the limit with retries.

### Webhook Relay Port
If running in Docker, you need to expose the relay port in `docker-compose.yml`:
```yaml
ports:
  - "3100:3100"
```

### OpenClaw Hooks Endpoint
Forward webhooks to OpenClaw at `/hooks/agent` with `Authorization: Bearer YOUR_HOOKS_TOKEN`.

### Model Names Matter
Use `anthropic/claude-sonnet-4-6` not `claude-sonnet-4-5`. The version suffix changed.

### Streaming Values
In OpenClaw config, `streaming: "none"` is INVALID. Use `"off"`, `"partial"`, `"block"`, or `"progress"`.

## API Reference

See [docs/api-reference.md](docs/api-reference.md) for the complete Allo API documentation.

## Webhook Payloads

See [docs/webhook-payloads.md](docs/webhook-payloads.md) for SMS_RECEIVED and CALL_RECEIVED formats.

## License

MIT
