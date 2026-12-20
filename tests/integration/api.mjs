import assert from 'node:assert/strict';
const base = process.env.DV_URL || 'http://127.0.0.1:4040';
const health = await fetch(base + '/health');
assert.equal(health.status, 200);
assert.equal((await health.json()).status, 'ok');
for (const url of ['https://example.com/video', 'file://youtube.com/test', 'https://youtube.com.evil.example/']) {
  const response = await fetch(base + '/api/download?' + new URLSearchParams({ url }));
  assert.equal(response.status, 400, url);
}
assert.equal((await fetch(base + '/api/download')).status, 400);
console.log('PASS: health y validación de URLs');
