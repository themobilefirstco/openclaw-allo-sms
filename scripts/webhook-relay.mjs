#!/usr/bin/env node
// Allo webhook relay for OpenClaw
// Receives Allo SMS/call webhooks and forwards to OpenClaw /hooks/agent
//
// Usage:
//   RELAY_PORT=3100 \
//   OPENCLAW_HOOKS_URL=http://localhost:18789/hooks/agent \
//   OPENCLAW_HOOKS_TOKEN=your_hooks_token \
//   node webhook-relay.mjs
//
// Register webhook with Allo:
//   curl -X POST "https://api.withallo.com/v1/api/webhooks" \
//     -H "Authorization: YOUR_ALLO_API_KEY" \
//     -H "Content-Type: application/json" \
//     -d '{"allo_number":"+1YOUR_NUMBER","url":"http://YOUR_SERVER:3100/webhook","topics":["SMS_RECEIVED","CALL_RECEIVED"],"enabled":true}'

import http from 'http';

const PORT = parseInt(process.env.RELAY_PORT || '3100');
const OPENCLAW_URL = process.env.OPENCLAW_HOOKS_URL || 'http://localhost:18789/hooks/agent';
const OPENCLAW_TOKEN = process.env.OPENCLAW_HOOKS_TOKEN;

if (!OPENCLAW_TOKEN) {
  console.error('OPENCLAW_HOOKS_TOKEN is required');
  process.exit(1);
}

function transformPayload(body) {
  const { topic, data } = body;

  if (topic === 'SMS_RECEIVED') {
    const fromNum = data.from_number || data.fromNumber || '';
    const toNum = data.to_number || data.toNumber || '';
    const fromName = data.from_name || data.fromName || '';
    const content = data.content || '';
    const sentAt = data.sent_at || data.sentAt || '';
    const from = fromName ? `${fromName} (${fromNum})` : fromNum;

    return {
      message: `Inbound SMS\nFrom: ${from}\nTo: ${toNum}\nTime: ${sentAt}\n\nMessage:\n"${content}"\n\nReply to: ${fromNum}`,
      name: 'Allo SMS',
      deliver: true,
      // Set your preferred channel and recipient:
      // channel: 'telegram',
      // to: 'YOUR_TELEGRAM_USER_ID',
    };
  }

  if (topic === 'CALL_RECEIVED') {
    const fromNum = data.from_number || data.fromNumber || '';
    const fromName = data.from_name || data.fromName || '';
    const from = fromName ? `${fromName} (${fromNum})` : fromNum;
    const summary = data.oneSentenceSummary || data.one_sentence_summary || data.summary || 'No summary';
    const duration = data.length || `${data.lengthInMinutes || data.length_in_minutes || 0}m`;
    let msg = `Call received\nFrom: ${from}\nTo: ${data.to || data.to_number || ''}\nDuration: ${duration}\nSummary: ${summary}`;
    if (data.concatenatedTranscript) msg += `\n\nTranscript:\n${data.concatenatedTranscript}`;

    return {
      message: msg,
      name: 'Allo Call',
      deliver: true,
    };
  }

  if (topic === 'PING') return null;

  return {
    message: `Allo event (${topic}):\n${JSON.stringify(data, null, 2)}`,
    name: 'Allo',
    deliver: false,
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    return res.end('OK');
  }

  if (req.method !== 'POST' || !req.url.startsWith('/webhook')) {
    res.writeHead(404);
    return res.end('Not found');
  }

  let body = '';
  for await (const chunk of req) body += chunk;

  try {
    const payload = JSON.parse(body);
    console.log(`[${new Date().toISOString()}] ${payload.topic} from ${payload.data?.fromNumber || payload.data?.from_number || 'unknown'}`);

    const transformed = transformPayload(payload);
    if (!transformed) {
      res.writeHead(200);
      return res.end('OK');
    }

    const url = new URL(OPENCLAW_URL);
    const postData = JSON.stringify(transformed);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENCLAW_TOKEN}`,
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    await new Promise((resolve, reject) => {
      const fwd = http.request(options, (fwdRes) => {
        let respBody = '';
        fwdRes.on('data', chunk => respBody += chunk);
        fwdRes.on('end', () => {
          console.log(`  -> OpenClaw: ${fwdRes.statusCode} ${respBody}`);
          resolve();
        });
      });
      fwd.on('error', reject);
      fwd.write(postData);
      fwd.end();
    });

    res.writeHead(200);
    res.end('OK');
  } catch (err) {
    console.error('Error:', err.message);
    res.writeHead(500);
    res.end('Error');
  }
});

server.listen(PORT, () => {
  console.log(`Allo webhook relay listening on :${PORT}`);
  console.log(`Forwarding to: ${OPENCLAW_URL}`);
});
