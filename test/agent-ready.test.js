import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const PORT = 3995;
const base = `http://127.0.0.1:${PORT}`;
async function boot() {
  const child = spawn('node', ['server.js'], { env: { ...process.env, PORT, APP_USER: 'u', APP_PASS_HASH: 'scrypt:aa:bb', SESSION_SECRET: 'x', DATA_DIR: '/tmp/zt-agent-test' }, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { await fetch(base + '/health'); return child; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  throw new Error('server did not start');
}

test('agent-ready public surface', async () => {
  const child = await boot();
  try {
    const get = (p, h) => fetch(base + p, { headers: h, redirect: 'manual' });
    assert.match(await (await get('/robots.txt')).text(), /Sitemap: .*sitemap\.xml/);
    assert.match(await (await get('/robots.txt')).text(), /Content-Signal:/);
    assert.match(await (await get('/sitemap.xml')).text(), /<urlset/);
    assert.match(await (await get('/llms.txt')).text(), /^# Zone Table/);
    assert.equal((await get('/.well-known/mcp/server-card.json')).status, 200);
    assert.equal((await get('/nope-does-not-exist')).status, 404);
    assert.equal((await get('/api/rooms/ABCD/book')).status, 401);
    const home = await get('/');
    assert.equal(home.status, 200);
    assert.ok(home.headers.get('link').includes('llms.txt'));
    const html = await home.text();
    assert.match(html, /application\/ld\+json/);
    assert.match(html, /rel="canonical"/);
    const md = await get('/', { accept: 'text/markdown' });
    assert.match(md.headers.get('content-type'), /markdown/);
    const rpc = await fetch(base + '/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
    assert.equal((await rpc.json()).result.tools[0].name, 'site_info');
  } finally { child.kill(); }
});
