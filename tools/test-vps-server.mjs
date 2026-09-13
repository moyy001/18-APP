// HTTP integration tests: real adapter + real form handler, fake providers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVpsServer } from '../vps/server.mjs';
import releaseWorker from './release-worker.js';

const networkFetch = globalThis.fetch;
test('VPS adapter local integration (no real third-party requests)', async t => {
  const env = { TURNSTILE_SECRET_KEY: 'TEST_ONLY', TELEGRAM_BOT_TOKEN: 'TEST_ONLY', TELEGRAM_CHAT_ID: 'TEST_ONLY' };
  const server = createVpsServer({ env });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  let mode = 'success', calls = [];
  globalThis.fetch = async (url, options) => {
    const target = String(url);
    calls.push({ target, options });
    assert.ok(options.signal, 'Provider requests have a deadline');
    if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      if (mode === 'verify-timeout') throw new DOMException('Test timeout', 'TimeoutError');
      return Response.json({ success: mode !== 'verify-fail' });
    }
    if (target.startsWith('https://api.telegram.org/botTEST_ONLY/')) {
      if (mode === 'telegram-timeout') throw new DOMException('Test timeout', 'TimeoutError');
      return Response.json({}, { status: mode === 'notify-fail' ? 502 : 200 });
    }
    if (target === 'https://api.resend.com/emails') return Response.json({});
    throw new Error('External request blocked by test.');
  };
  t.after(async () => {
    globalThis.fetch = networkFetch;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  });
  const valid = { name: 'Local test', email: 'test@example.invalid', message: 'Simulation only', 'cf-turnstile-response': 'TEST_ONLY' };
  async function post(fields = valid, headers = {}, rawBody) {
    const body = rawBody ?? new URLSearchParams(fields);
    return networkFetch(base + '/api/contact', { method: 'POST', body, headers: { origin: base, ...headers } });
  }
  async function status(response, expected, ok = false) {
    assert.equal(response.status, expected);
    assert.match(response.headers.get('content-type'), /application\/json/);
    assert.equal((await response.json()).ok, ok);
  }
  for (const route of ['/', '/premium/', '/2020-statistics.html']) await t.test(`page ${route}`, async () => {
    const response = await networkFetch(base + route);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    await response.body.cancel();
  });
  await t.test('Pages canonical redirects and extensionless statistics route', async () => {
    for (const [route, target] of Object.entries({ '/index.html': '/', '/premium': '/premium/', '/premium/index.html': '/premium/', '/2020-statistics.html': '/2020-statistics' })) {
      const response = await networkFetch(base + route + '?source=local', { redirect: 'manual' });
      assert.equal(response.status, 308);
      assert.equal(response.headers.get('location'), target + '?source=local');
      await response.body.cancel();
    }
    const response = await networkFetch(base + '/2020-statistics');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    await response.body.cancel();
  });
  for (const filename of ['appscreen-7.webp', 'appscreen-8.webp', 'MarketAnalysis-3.webp', 'MarketAnalysis-4.webp', 'MarketAnalysis-5.webp']) {
    await t.test(`restored original image ${filename}`, async () => {
      const response = await networkFetch(base + '/assets/images/' + filename);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), 'image/webp');
      const bytes = Buffer.from(await response.arrayBuffer());
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    });
  }
  await t.test('JavaScript MIME and HEAD', async () => {
    const response = await networkFetch(base + '/assets/js/cloudflare-forms.js', { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.ok(Number(response.headers.get('content-length')) > 0);
    assert.equal(await response.text(), '');
  });
  for (const route of ['/README.md', '/.env', '/.git/config', '/vps/config.env.example', '/functions/api/contact.js', '/api/nope', '/absent.html']) {
    await t.test(`not publicly served: ${route}`, async () => status(await networkFetch(base + route), 404));
  }
  await t.test('encoded traversal and malformed paths rejected', async () => {
    for (const route of ['/..%2fREADME.md', '/%2e%2e%5cREADME.md', '/%00', '/%zz']) {
      const response = await networkFetch(base + route);
      assert.ok([400, 404].includes(response.status));
      await response.body.cancel();
    }
  });
  await t.test('static POST and contact GET are 405', async () => {
    await status(await networkFetch(base + '/', { method: 'POST' }), 405);
    await status(await networkFetch(base + '/api/contact'), 405);
  });
  await t.test('cross-origin rejected before provider calls', async () => {
    calls = [];
    await status(await post(valid, { origin: 'https://other.example.invalid' }), 403);
    assert.equal(calls.length, 0);
  });
  await t.test('missing Origin rejected', async () => {
    await status(await networkFetch(base + '/api/contact', { method: 'POST', body: new URLSearchParams(valid) }), 403);
  });
  await t.test('JSON is not accepted as a form', async () => status(await post({}, { 'content-type': 'application/json' }, '{}'), 415));
  await t.test('malformed multipart rejected', async () => status(await post({}, { 'content-type': 'multipart/form-data; boundary=none' }, 'bad body'), 400));
  await t.test('oversized Content-Length rejected', async () => status(await post({ message: 'x'.repeat(21000) }), 413));
  await t.test('chunked body actual byte limit enforced', async () => {
    const result = await new Promise((resolve, reject) => {
      const req = http.request(base + '/api/contact', { method: 'POST', headers: { origin: base, 'content-type': 'application/x-www-form-urlencoded', 'transfer-encoding': 'chunked' } }, res => {
        let body = '';
        res.on('data', chunk => { body += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, body }));
      });
      req.on('error', reject);
      req.write('message=' + 'x'.repeat(21000));
      req.end();
    });
    assert.equal(result.status, 413);
    assert.equal(JSON.parse(result.body).ok, false);
  });
  await t.test('missing secrets returns 503', async () => {
    delete env.TURNSTILE_SECRET_KEY;
    try { await status(await post(), 503); } finally { env.TURNSTILE_SECRET_KEY = 'TEST_ONLY'; }
  });
  await t.test('invalid email and incomplete fields return 400', async () => {
    await status(await post({ ...valid, email: 'invalid' }), 400);
    await status(await post({ email: valid.email }), 400);
    await status(await post({ ...valid, form_type: 'unsupported' }), 400);
  });
  await t.test('honeypot reports success without notifications', async () => {
    calls = [];
    await status(await post({ website: 'bot' }), 200, true);
    assert.equal(calls.length, 0);
  });
  await t.test('verification failure returns 400', async () => {
    mode = 'verify-fail';
    try { await status(await post(), 400); } finally { mode = 'success'; }
  });
  await t.test('verification timeout returns a safe error', async () => {
    mode = 'verify-timeout';
    try { await status(await post(), 500); } finally { mode = 'success'; }
  });
  await t.test('no notification channel returns 503', async () => {
    delete env.TELEGRAM_BOT_TOKEN;
    try { await status(await post(), 503); } finally { env.TELEGRAM_BOT_TOKEN = 'TEST_ONLY'; }
  });
  await t.test('notification rejection returns 502', async () => {
    mode = 'notify-fail';
    try { await status(await post(), 502); } finally { mode = 'success'; }
  });
  await t.test('notification timeout returns 502', async () => {
    mode = 'telegram-timeout';
    try { await status(await post(), 502); } finally { mode = 'success'; }
  });
  await t.test('email success survives Telegram timeout', async () => {
    mode = 'telegram-timeout';
    Object.assign(env, { RESEND_API_KEY: 'TEST_ONLY', NOTIFY_EMAIL_TO: 'test@example.invalid', NOTIFY_EMAIL_FROM: 'test@example.invalid' });
    try { await status(await post(), 200, true); }
    finally { mode = 'success'; delete env.RESEND_API_KEY; delete env.NOTIFY_EMAIL_TO; delete env.NOTIFY_EMAIL_FROM; }
  });
  await t.test('contact and newsletter succeed with multipart form', async () => {
    const body = new FormData();
    for (const [key, value] of Object.entries(valid)) body.set(key, value);
    await status(await post({}, {}, body), 200, true);
    await status(await post({ email: valid.email, form_type: 'newsletter', 'cf-turnstile-response': 'TEST_ONLY' }), 200, true);
  });
  await t.test('untrusted client IP headers not forwarded', async () => {
    calls = [];
    await status(await post(valid, { 'cf-connecting-ip': '203.0.113.1', 'x-forwarded-for': '203.0.113.1' }), 200, true);
    const verify = calls.find(call => call.target.includes('siteverify'));
    assert.equal(verify.options.body.has('remoteip'), false);
  });
  await t.test('byte ranges and If-Range fallback', async () => {
    const route = '/assets/images/appscreen-7.webp';
    const original = await readFile(new URL('../site' + route, import.meta.url));
    let response = await networkFetch(base + route, { headers: { range: 'bytes=0-15' } });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('content-range'), `bytes 0-15/${original.length}`);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), original.subarray(0, 16));
    response = await networkFetch(base + route, { headers: { range: 'bytes=-10' } });
    assert.equal(response.status, 206);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), original.subarray(-10));
    response = await networkFetch(base + route, { headers: { range: 'bytes=999999999-' } });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get('content-range'), `bytes */${original.length}`);
    await response.body.cancel();
    response = await networkFetch(base + route, { headers: { range: 'bytes=0-15', 'if-range': 'Mon, 01 Jan 1990 00:00:00 GMT' } });
    assert.equal(response.status, 200);
    await response.body.cancel();
  });
  await t.test('production requires a single HTTPS origin', () => {
    assert.throws(() => createVpsServer({ env: { NODE_ENV: 'production' } }), /Production requires/);
    assert.throws(() => createVpsServer({ env: { PUBLIC_ORIGIN: 'https://example.com/path' } }), /exact/);
    assert.throws(() => createVpsServer({ env: { NODE_ENV: 'production', PUBLIC_ORIGIN: 'http://example.com' } }), /Production requires/);
  });
  await t.test('symlink cannot expose files outside site root', async () => {
    const temp = await mkdtemp(path.join(os.tmpdir(), 'aprapp-vps-test-'));
    const root = path.join(temp, 'site');
    await mkdir(root);
    await mkdir(path.join(temp, 'private'));
    await writeFile(path.join(temp, 'private', 'secret.txt'), 'TEST_ONLY');
    await symlink(path.join(temp, 'private'), path.join(root, 'leak'), process.platform === 'win32' ? 'junction' : 'dir');
    const isolated = createVpsServer({ env: {}, siteRoot: root });
    await new Promise(resolve => isolated.listen(0, '127.0.0.1', resolve));
    try {
      await status(await networkFetch(`http://127.0.0.1:${isolated.address().port}/leak/secret.txt`), 404);
    } finally {
      isolated.closeAllConnections();
      await new Promise(resolve => isolated.close(resolve));
      // Only remove the exact mkdtemp child of the OS temp directory, never a computed root.
      const actual = path.resolve(temp);
      assert.equal(path.dirname(actual), path.resolve(os.tmpdir()));
      assert.ok(path.basename(actual).startsWith('aprapp-vps-test-'));
      await rm(actual, { recursive: true, force: true });
    }
  });
});

test('Direct-upload worker regression (mock providers only)', async t => {
  let mode = 'success';
  globalThis.fetch = async (url, options) => {
    assert.ok(options.signal);
    if (String(url).includes('siteverify')) return Response.json({ success: true });
    if (String(url).startsWith('https://api.telegram.org/botTEST_ONLY/')) {
      if (mode === 'timeout') throw new DOMException('Test timeout', 'TimeoutError');
      return Response.json({});
    }
    if (String(url) === 'https://api.resend.com/emails') return Response.json({});
    throw new Error('External request blocked.');
  };
  t.after(() => { globalThis.fetch = networkFetch; });
  const env = { TURNSTILE_SECRET_KEY: 'TEST_ONLY', TELEGRAM_BOT_TOKEN: 'TEST_ONLY', TELEGRAM_CHAT_ID: 'TEST_ONLY' };
  const valid = { name: 'Local test', email: 'test@example.invalid', message: 'Simulation', 'cf-turnstile-response': 'TEST_ONLY' };
  const post = fields => new Request('https://example.invalid/api/contact', { method: 'POST', body: new URLSearchParams(fields) });
  await t.test('missing secrets and unsupported type rejected', async () => {
    assert.equal((await releaseWorker.fetch(post(valid), {})).status, 503);
    assert.equal((await releaseWorker.fetch(post({ ...valid, form_type: 'unknown' }), env)).status, 400);
  });
  await t.test('contact succeeds', async () => {
    const response = await releaseWorker.fetch(post(valid), env);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).ok, true);
  });
  await t.test('all notification timeouts fail; alternate channel success accepted', async () => {
    mode = 'timeout';
    assert.equal((await releaseWorker.fetch(post(valid), env)).status, 502);
    const both = { ...env, RESEND_API_KEY: 'TEST_ONLY', NOTIFY_EMAIL_TO: 'test@example.invalid', NOTIFY_EMAIL_FROM: 'test@example.invalid' };
    assert.equal((await releaseWorker.fetch(post(valid), both)).status, 200);
  });
  await t.test('assets and GET follow existing contract', async () => {
    assert.equal((await releaseWorker.fetch(new Request('https://example.invalid/api/contact'), env)).status, 405);
    assert.equal((await releaseWorker.fetch(new Request('https://example.invalid/'), { ASSETS: { fetch: () => new Response('TEST_ONLY') } })).status, 200);
  });
});
