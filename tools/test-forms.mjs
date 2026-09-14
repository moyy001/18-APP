import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { onRequestPost } from '../functions/api/contact.js';
import releaseWorker from './release-worker.js';

const source = await readFile(new URL('../site/assets/js/cloudflare-forms.js', import.meta.url), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));

// Minimal DOM boundary: execute the real browser script, simulate providers only.
function harness({ configured = true, fetchImpl = async () => Response.json({ ok: true }) } = {}) {
  const results = new Map(), resets = [], calls = [], timers = new Map();
  const forms = ['contact-form', 'mc-form'].map(id => {
    const button = { tagName: 'INPUT', value: 'Submit', disabled: false };
    const widget = { getAttribute: () => configured ? 'TEST_ONLY' : 'YOUR_TURNSTILE_SITE_KEY' };
    const result = { dataset: {}, setAttribute() {}, replaceChildren(child) { this.text = child.textContent; } };
    results.set(id === 'contact-form' ? '#contact-result' : '#mc-result', result);
    return {
      id, button, widget, result, resetCount: 0,
      fields: { contact_name: 'Local test', contact_email: 'test@example.invalid', contact_message: 'Keep this message', mc_email: 'test@example.invalid', 'cf-turnstile-response': 'TEST_ONLY' },
      querySelector: selector => selector === '.cf-turnstile' ? widget : button,
      setAttribute() {}, removeAttribute() {},
      reset() { this.resetCount++; this.fields = {}; }
    };
  });
  let submitListener;
  const window = { turnstile: { render: widget => forms.findIndex(form => form.widget === widget), reset: id => resets.push(id) } };
  const document = {
    head: { appendChild() {} },
    createElement: () => ({ style: {}, setAttribute() {} }),
    querySelectorAll: () => forms,
    querySelector: selector => results.get(selector),
    addEventListener: (_, callback) => { submitListener = callback; }
  };
  vm.runInNewContext(source, {
    document, window, location: { href: 'http://127.0.0.1/' }, AbortController,
    FormData: class extends Map { constructor(form) { super(Object.entries(form.fields)); } },
    fetch: (...args) => { calls.push(args); return fetchImpl(...args); },
    setTimeout: callback => { const id = timers.size + 1; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id)
  });
  if (configured) window.aprappTurnstileReady();
  return { forms, calls, resets, timers, window, submit: form => submitListener({ target: form, preventDefault() {}, stopImmediatePropagation() {} }) };
}

test('unconfigured form preserves input and sends nothing', async () => {
  const h = harness({ configured: false });
  h.submit(h.forms[0]); await tick();
  assert.equal(h.calls.length, 0);
  assert.equal(h.forms[0].resetCount, 0);
  assert.match(h.forms[0].result.text, /暂未开放/);
});
test('invalid fields and missing token never call the backend', async () => {
  const h = harness(), form = h.forms[0];
  form.fields.contact_email = 'invalid'; h.submit(form); await tick();
  assert.match(form.result.text, /邮箱格式/);
  form.fields.contact_email = 'test@example.invalid'; delete form.fields['cf-turnstile-response'];
  h.submit(form); await tick();
  assert.match(form.result.text, /验证码/);
  assert.equal(h.calls.length, 0);
});
test('duplicate submits wait for confirmed success and reset only their own widget', async () => {
  let finish;
  const h = harness({ fetchImpl: () => new Promise(resolve => { finish = resolve; }) }), form = h.forms[1];
  h.submit(form); h.submit(form);
  assert.equal(h.calls.length, 1);
  assert.equal(form.button.disabled, true);
  assert.equal(form.resetCount, 0);
  assert.equal(h.calls[0][1].body.get('form_type'), 'newsletter');
  finish(Response.json({ ok: true, message: 'Delivered' })); await tick();
  assert.equal(form.resetCount, 1);
  assert.equal(form.result.dataset.state, 'success');
  assert.deepEqual(h.resets, [1]);
  assert.equal(form.button.disabled, false);
  assert.equal(form.button.value, 'Submit');
});
test('provider failure is plain text, preserves input and enables retry', async () => {
  const h = harness({ fetchImpl: async () => Response.json({ ok: false, message: '<img src=x onerror=alert(1)>' }, { status: 502 }) });
  h.submit(h.forms[0]); await tick();
  assert.equal(h.forms[0].resetCount, 0);
  assert.equal(h.forms[0].fields.contact_message, 'Keep this message');
  assert.equal(h.forms[0].result.text, '<img src=x onerror=alert(1)>');
  assert.equal(h.forms[0].result.dataset.state, 'error');
  assert.equal(h.forms[0].button.disabled, false);
  assert.deepEqual(h.resets, [0]);
});
test('invalid JSON and network errors cannot report success', async () => {
  for (const fetchImpl of [async () => new Response('<html>error</html>'), async () => { throw new Error('Offline'); }]) {
    const h = harness({ fetchImpl }); h.submit(h.forms[0]); await tick();
    assert.equal(h.forms[0].resetCount, 0);
    assert.equal(h.forms[0].result.dataset.state, 'error');
    assert.equal(h.forms[0].button.disabled, false);
  }
});
test('timeout preserves input without claiming delivery or definite non-delivery', async () => {
  const h = harness({ fetchImpl: (_, options) => new Promise((_, reject) => options.signal.addEventListener('abort', () => reject(new Error('Aborted')))) });
  h.submit(h.forms[0]); [...h.timers.values()][0](); await tick();
  assert.match(h.forms[0].result.text, /暂未确认是否送达/);
  assert.equal(h.forms[0].resetCount, 0);
  assert.equal(h.forms[0].button.disabled, false);
});
test('widget reset errors cannot reverse a confirmed submission', async () => {
  const h = harness(); h.window.turnstile.reset = () => { throw new Error('Widget unavailable'); };
  h.submit(h.forms[0]); await tick();
  assert.equal(h.forms[0].result.dataset.state, 'success');
  assert.equal(h.forms[0].button.disabled, false);
});
test('Pages and generated worker enforce the actual byte limit without Content-Length', async () => {
  for (const handle of [request => onRequestPost({ request, env: { TURNSTILE_SECRET_KEY: 'TEST_ONLY' } }), request => releaseWorker.fetch(request, { TURNSTILE_SECRET_KEY: 'TEST_ONLY' })]) {
    const request = new Request('https://example.invalid/api/contact', {
      method: 'POST', body: 'message=' + 'x'.repeat(21000), headers: { 'content-type': 'application/x-www-form-urlencoded' }
    });
    assert.equal(request.headers.get('content-length'), null);
    assert.equal((await handle(request)).status, 413);
  }
});
