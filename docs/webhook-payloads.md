# Allo Webhook Payloads

## Available Topics

- `SMS_RECEIVED` - Inbound SMS message
- `SMS_SENT` - Outbound SMS confirmation
- `CALL_RECEIVED` - Inbound call with recording/transcript
- `CONTACT_CREATED` - New contact added
- `CONTACT_UPDATED` - Contact modified
- `PING` - Health check (ignore)

## SMS_RECEIVED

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

Note: Some fields may use snake_case (`from_number`) instead of camelCase (`fromNumber`). Handle both.

## CALL_RECEIVED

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
    "oneSentenceSummary": "Brief summary",
    "concatenatedTranscript": "Full transcript text...",
    "transcriptions": [],
    "type": "INBOUND",
    "lengthInMinutes": 5.5
  }
}
```
