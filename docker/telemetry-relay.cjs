// Local development only. Forward telemetry to the API without exposing its other routes.
const http = require('node:http');
const allowed = new Set(['/api/telemetry', '/api/telemetry/activity']);
const limits = new Map();
const server = http.createServer((req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  if (req.method === 'GET' && req.url === '/health') return reply(200, { status: 'ok' });
  if (req.method !== 'POST' || !allowed.has(req.url)) return reply(404, { error: 'not found' });
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) return reply(415, { error: 'content type' });
  const now = Date.now();
  const key = req.socket.remoteAddress || 'unknown';
  if (limits.size >= 1000) for (const [ip, entry] of limits) if (now >= entry.until) limits.delete(ip);
  if (!limits.has(key) && limits.size >= 1000) return reply(429, { error: 'rate limit' });
  let entry = limits.get(key);
  if (!entry || now >= entry.until) { entry = { count: 0, until: now + 60000 }; limits.set(key, entry); }
  if (++entry.count > 60) return reply(429, { error: 'rate limit' });
  let size = 0;
  const chunks = [];
  req.on('data', chunk => {
    size += chunk.length;
    if (size <= 8192) chunks.push(chunk);
  });
  req.on('end', async () => {
    if (size > 8192) return reply(413, { error: 'too large' });
    try {
      const upstream = await fetch('http://api:3001' + req.url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: Buffer.concat(chunks), signal: AbortSignal.timeout(5000),
      });
      reply(upstream.status, { accepted: upstream.status === 202 });
    } catch { reply(503, { error: 'upstream unavailable' }); }
  });
  req.on('error', () => { if (!res.headersSent) reply(400, { error: 'request error' }); });
});
server.requestTimeout = 10000;
server.headersTimeout = 10000;
server.listen(8080, '0.0.0.0');
