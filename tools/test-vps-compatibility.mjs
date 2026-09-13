// Read-only local compatibility checks. This does not deploy or contact providers.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const base = new URL(process.argv[2] || 'http://127.0.0.1:8125/');
if (!['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) {
  throw new Error('Only a loopback local test server is allowed.');
}
const networkFetch = globalThis.fetch;
const results = [];
const warnings = [];
const required = new Set(['/index.html', '/premium/index.html', '/2020-statistics.html']);
function check(label, passed, detail = '') {
  results.push({ label, passed, detail });
}
async function exactFile(relative) {
  let directory = site;
  for (const segment of relative.split('/').filter(Boolean)) {
    const names = await readdir(directory).catch(() => []);
    if (!names.includes(segment)) return false;
    directory = path.join(directory, segment);
  }
  return true;
}
const pending = ['/index.html', '/premium/index.html', '/2020-statistics.html'];
const visited = new Set();
while (pending.length) {
  const route = pending.shift();
  if (visited.has(route)) continue;
  visited.add(route);
  const relative = decodeURIComponent(route.slice(1));
  const exact = await exactFile(relative);
  if (exact || required.has(route)) check(`Linux exact path ${route}`, exact);
  else warnings.push(`Missing CSS reference (may be unused or a font fallback): ${route}`);
  if (!exact) continue;
  const response = await networkFetch(new URL(route, base), { signal: AbortSignal.timeout(10000) });
  check(`HTTP asset ${route}`, response.ok, `status=${response.status}`);
  if (!response.ok) continue;
  const ext = path.extname(relative).toLowerCase();
  const mime = response.headers.get('content-type') || '';
  if (['.html', '.js', '.css'].includes(ext)) {
    check(`MIME ${route}`, ext === '.html' ? mime.includes('text/html') : ext === '.css' ? mime.includes('text/css') : /javascript/.test(mime), mime);
  }
  if (!['.html', '.css'].includes(ext)) {
    await response.body?.cancel();
    continue;
  }
  const rawText = await response.text();
  const text = ext === '.html' ? rawText.replace(/<!--[\s\S]*?-->/g, '') : rawText.replace(/\/\*[\s\S]*?\*\//g, '');
  const references = ext === '.html'
    ? [...text.matchAll(/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi)].map(match => match[1])
    : [...text.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gi)].map(match => match[1]);
  for (const reference of references) {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) continue;
    const resolved = new URL(reference.replaceAll('&amp;', '&'), new URL(route, base));
    if (resolved.origin !== base.origin) continue;
    let candidate = resolved.pathname;
    if (candidate.endsWith('/')) candidate += 'index.html';
    if (ext === '.html') required.add(candidate);
    pending.push(candidate);
  }
}
for (const route of ['/', '/premium/', '/2020-statistics.html']) {
  const response = await networkFetch(new URL(route, base));
  check(`Public page route ${route}`, response.ok && /text\/html/.test(response.headers.get('content-type') || ''));
  await response.body?.cancel();
}
const apiResponse = await networkFetch(new URL('/api/contact', base), { method: 'POST', body: new FormData() });
check('Unconfigured local form endpoint rejects submission (not a fake success)', !apiResponse.ok, `status=${apiResponse.status}; use test:vps for backend coverage`);
await apiResponse.body?.cancel();

// Load the real Pages handler without changing source/module configuration.
const handlerSource = await readFile(path.join(root, 'functions/api/contact.js'), 'utf8');
const handler = await import(`data:text/javascript;base64,${Buffer.from(handlerSource).toString('base64')}`);
let mockCalls = [];
let providerMode = 'success';
globalThis.fetch = async (url) => {
  const target = String(url);
  mockCalls.push(target);
  if (target === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({ success: providerMode !== 'verification-fail' }), { status: 200 });
  }
  if (target.startsWith('https://api.telegram.org/botTEST_ONLY/')) {
    return new Response('{}', { status: providerMode === 'notify-fail' ? 502 : 200 });
  }
  if (target === 'https://api.resend.com/emails') return new Response('{}', { status: 200 });
  throw new Error('Unexpected provider request blocked by local test.');
};
try {
  const testEnv = { TURNSTILE_SECRET_KEY: 'TEST_ONLY', TELEGRAM_BOT_TOKEN: 'TEST_ONLY', TELEGRAM_CHAT_ID: 'TEST_ONLY' };
  async function post(label, fields, env, expectedStatus, mode = 'success') {
    providerMode = mode;
    mockCalls = [];
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    const request = new Request(new URL('/api/contact', base), { method: 'POST', body: form });
    const response = await handler.onRequestPost({ request, env });
    const payload = await response.json();
    check(`Pages handler (mock providers): ${label}`, response.status === expectedStatus && payload.ok === (expectedStatus === 200), `status=${response.status}`);
    return mockCalls;
  }
  const valid = { name: 'Local test', email: 'test@example.invalid', message: 'Local simulation only', 'cf-turnstile-response': 'TEST_ONLY' };
  await post('missing secrets', valid, {}, 503);
  await post('invalid email', { ...valid, email: 'invalid' }, testEnv, 400);
  await post('missing contact fields', { email: valid.email }, testEnv, 400);
  await post('verification rejected', valid, testEnv, 400, 'verification-fail');
  const honeypotCalls = await post('honeypot', { website: 'bot' }, testEnv, 200);
  check('Honeypot sends no notification', honeypotCalls.length === 0);
  await post('no notification channel', valid, { TURNSTILE_SECRET_KEY: 'TEST_ONLY' }, 503);
  await post('notification rejected', valid, testEnv, 502, 'notify-fail');
  await post('contact success', valid, testEnv, 200);
  await post('newsletter success', { email: valid.email, form_type: 'newsletter', 'cf-turnstile-response': 'TEST_ONLY' }, testEnv, 200);
  check('Pages handler GET rejected', handler.onRequest().status === 405);
} finally {
  globalThis.fetch = networkFetch;
}
const failures = results.filter(result => !result.passed);
for (const result of failures) console.log(`FAIL ${result.label} ${result.detail}`);
for (const warning of warnings) console.log(`WARN ${warning}`);
console.log(JSON.stringify({ checkedFiles: visited.size, passed: results.length - failures.length, failed: failures.length, warnings: warnings.length, backend: 'Real Pages handler with mocked providers; no external notifications sent', limitations: ['Not a real Linux/Nginx deployment', 'No browser interaction or live Crisp test', 'No real Turnstile/Telegram/Resend credentials used', 'Use vps/server.mjs instead of a pure static server for form execution'] }, null, 2));
process.exitCode = failures.length ? 1 : 0;
