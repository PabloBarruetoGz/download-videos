// LAN-only bridge to the loopback-bound LOCAL API.
const http = require('node:http');
const host = process.env.DV_LAN_HOST;
if (!host || !/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(host)) {
  throw new Error('Set DV_LAN_HOST to the private LAN address of this Mac.');
}
const server = http.createServer((req, res) => {
  const path = new URL(req.url || '/', 'http://localhost');
  if (req.method !== 'GET' || !['/health', '/api/download'].includes(path.pathname)) {
    res.writeHead(404).end();
    return;
  }
  const upstream = http.request({
    hostname: '127.0.0.1', port: 4040, path: path.pathname + path.search, method: 'GET',
  }, (response) => {
    res.writeHead(response.statusCode || 502, response.headers);
    response.pipe(res);
  });
  upstream.setTimeout(660000, () => upstream.destroy(new Error('timeout')));
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  res.on('close', () => { if (!res.writableFinished) upstream.destroy(); });
  upstream.end();
});
server.listen(4041, host, () => console.log(`LOCAL API bridge http://${host}:4041`));
