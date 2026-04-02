---
name: allo-sms
description: >
  Manage SMS on Sarah's Allo numbers via the Allo API.
  Use when: receiving inbound SMS (via webhook), reading SMS context,
  replying to SMS, or sending new SMS messages.
  Sarah has 3 numbers: +13055635112 (direct line), +13055635112 (ads/800), +18882982556 (website).
---

# Allo SMS & Contact Management

## Sarah's Numbers

| Number | Role | When to use |
|--------|------|-------------|
| **+13055635112** | Sarah's direct line | SMS NOT ENABLED on API. Do NOT send from this number. Inbound only. |
| **+13055635112** | 800/ads line | Ads inbound + OUTBOUND SMS. Use this for all US outbound SMS. |
| **+18882982556** | Website toll-free | Website inbound. Reply FROM +13055635112. |

**RULE:** Always send outbound SMS from +13055635112 (Sarah's direct line), even when replying to someone who texted the 800 or website number.

## Authentication

- **API Key:** `b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa`
- **Header:** `Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa` (NO "Bearer" prefix)
- **Base URL:** `https://api.withallo.com`

## Rate Limits

- **Default:** 1000 requests/day
- **429 Response:** `{"code": "API_KEY_QUOTA_EXCEEDED", "details": [{"message": "limit=1000;type=DAILY;reset_in=3600"}]}`
- If rate limited, wait and retry. Do not burn through the daily quota on retries.

---

## API Reference

### Send SMS (US)

**POST** `/v1/api/sms`

```bash
curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  -H "Content-Type: application/json" \
  -d '{"from": "+13055635112", "to": "+1XXXXXXXXXX", "message": "Hello!"}'
```

**Request body:**
- `from` (string, required): Sarah's number. Always use `+13055635112`.
- `to` (string, required): Recipient in E.164 format. Must be same country as `from`.
- `message` (string, required): 1-1000 characters.

**Success (200):**
```json
{
  "data": {
    "from_number": "+13055635112",
    "sender_id": null,
    "to_number": "+1XXXXXXXXXX",
    "type": "OUTBOUND",
    "content": "Hello!",
    "start_date": "2024-01-15T10:30:00"
  }
}
```

**Errors:**
- `FROM_NUMBER_NOT_FOUND` (400): Number not on account
- `INVALID_TO_NUMBER` (400): Bad phone format
- `TO_NUMBER_COUNTRY_MISMATCH` (400): US number can only text US numbers
- `INVALID_LENGTH` (400): Message empty or >1000 chars
- `API_KEY_INVALID` (401): Bad API key
- `API_KEY_INSUFFICIENT_SCOPE` (403): Need SMS_SEND scope
- `API_KEY_QUOTA_EXCEEDED` (429): Daily limit hit

### Send SMS (France)

**POST** `/v1/api/sms` (same endpoint, different fields)

```bash
curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  -H "Content-Type: application/json" \
  -d '{"sender_id": "Allo", "to": "+33612345678", "message": "Bonjour!"}'
```

**Key differences from US:**
- Uses `sender_id` (alphanumeric, verified by Allo team) instead of `from` number
- French mobile numbers (+33 6xx/7xx) cannot send SMS via API
- Marketing SMS restricted to weekdays 08:00-20:00
- Marketing must include opt-out: "STOP au 36179"
- Sender ID setup takes 1-5 business days

**Errors specific to France:**
- `INVALID_SENDER_ID`: Sender ID not verified
- `SENDER_ID_NOT_ACTIVE`: Sender ID pending verification

### Search Contacts

**GET** `/v1/api/contacts`

```bash
curl -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/contacts?size=100&page=0"
```

**Query params:**
- `size` (1-100, default 10): Results per page
- `page` (0-indexed, default 0): Page number

**Response fields per contact:**
- `id`: Unique contact ID (e.g., "cnt_abc123")
- `name`, `last_name`: Contact name
- `company`: Object with `name` and `id`
- `job_title`, `website`, `status`
- `numbers`: Array of phone numbers
- `emails`: Array of email addresses
- `engagement`: ENGAGED, COOLING, or COLD
- `last_activity_date`: Last interaction timestamp
- `is_archived`: Boolean

**LIMITATION:** No phone/email filter. To find a contact by phone, use the Calls endpoint instead.

### Get Contact (Full Details)

**GET** `/v1/api/contact/{contact_id}`

```bash
curl -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/contact/{contact_id}?extend=engagement,activity"
```

**Query params:**
- `extend` (optional): Comma-separated. Options: `engagement`, `activity`

**Response includes:**
- All contact fields from Search
- `integration_data`: CRM data keyed by type (HUBSPOT, SALESFORCE, etc.)
- `custom_properties`: Custom fields
- `activity`: Array of recent interactions:
  ```json
  {
    "type": "INBOUND_SMS|OUTBOUND_SMS|INBOUND_CALL|OUTBOUND_CALL",
    "made_by": "string",
    "made_at": "ISO 8601",
    "allo_number": "string (calls only)",
    "content": "string (SMS only)"
  }
  ```
- `conversation_url`: Path to full conversation endpoint

### Get Conversation History

**GET** `/v1/api/contact/{contact_id}/conversation`

```bash
curl -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/contact/{contact_id}/conversation?size=50&page=0&allo_number=%2B13055635112"
```

Returns all calls + SMS messages with this contact, paginated.

### Find Contact by Phone (via Calls)

**GET** `/v1/api/calls`

```bash
curl -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/calls?allo_number=%2B13055635112&contact_number=%2B1XXXXXXXXXX&size=1"
```

**Why:** Search Contacts has NO phone filter. Use this to find a contact by their phone number.

### List Phone Numbers

**GET** `/v1/api/numbers`

```bash
curl -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/numbers"
```

Returns all Allo numbers with `number`, `name`, `country`, `is_shared_number`.

### Webhooks

**GET** `/v1/api/webhooks` — List all webhooks

**POST** `/v1/api/webhooks` — Create webhook
```json
{
  "allo_number": "+13055635112",
  "url": "http://187.77.219.60:3101/webhook/allo",
  "topics": ["SMS_RECEIVED", "CALL_RECEIVED"],
  "enabled": true
}
```

**DELETE** `/v1/api/webhooks/{webhook_id}` — Delete webhook

**Available topics:** CALL_RECEIVED, SMS_RECEIVED, SMS_SENT, CONTACT_CREATED, CONTACT_UPDATED, PING

### Webhook Payload: SMS_RECEIVED

```json
{
  "topic": "SMS_RECEIVED",
  "data": {
    "id": "sms_abc123",
    "direction": "INBOUND",
    "type": "SMS",
    "content": "Message text here",
    "sentAt": "2024-01-15T10:30:00Z",
    "fromNumber": "+1234567890",
    "toNumber": "+13055635112",
    "fromName": "John Doe",
    "toName": "Sarah's Direct Line"
  }
}
```

### Webhook Payload: CALL_RECEIVED

```json
{
  "topic": "CALL_RECEIVED",
  "data": {
    "id": "call_abc123",
    "fromNumber": "+1234567890",
    "fromName": "John Doe",
    "to": "+13055635112",
    "recordingUrl": "https://...",
    "summary": "AI summary of the call",
    "transcriptions": [...],
    "type": "INBOUND",
    "lengthInMinutes": 5.5
  }
}
```

---

## MANDATORY: SMS Response Workflow

**DO NOT SKIP STEPS. ALWAYS GET FULL CONTEXT BEFORE REPLYING.**

### Step 1: Identify the Contact
```bash
# Try to find contact by phone number using calls endpoint
curl -s -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/calls?allo_number=%2B13055635112&contact_number={phone}&size=1"
```

### Step 2: Get Full Conversation History
```bash
curl -s -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/contact/{contact_id}/conversation?size=50&allo_number=%2B13055635112"
```

### Step 3: Get Contact Details
```bash
curl -s -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  "https://api.withallo.com/v1/api/contact/{contact_id}?extend=engagement,activity"
```

### Step 4: Analyze Context
- Review full conversation (calls + SMS)
- Check engagement level
- Read call transcripts/summaries
- Understand relationship context

### Step 5: Draft Reply
- Use product knowledge from /data/.openclaw/workspace/knowledge/
- Match language to prospect (EN for +1, FR for +33)
- Be warm, direct, helpful — like Sarah

### Step 6: Send Reply
```bash
curl -X POST "https://api.withallo.com/v1/api/sms" \
  -H "Authorization: b486fbc7-8f6b-4f6b-8b60-0cfe0f0fabaa" \
  -H "Content-Type: application/json" \
  -d '{"from": "+13055635112", "to": "{phone}", "message": "{reply_text}"}'
```

**ALWAYS reply from +13055635112** regardless of which number received the inbound SMS.
