const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const clean = (value, max) => String(value || "").trim().slice(0, max);
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const htmlEscape = (value) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

// Count actual bytes even when Content-Length is absent (streamed requests).
async function readForm(request) {
  const reader = request.body?.getReader();
  const chunks = [];
  let size = 0;
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 20_000) {
          await reader.cancel();
          throw Object.assign(new Error("Body limit exceeded"), { status: 413 });
        }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
  }
  return new Response(new Blob(chunks), { headers: { "content-type": request.headers.get("content-type") || "" } }).formData();
}

async function verifyTurnstile(secret, token, ip) {
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(10_000) });
  return response.ok && Boolean((await response.json()).success);
}

async function notifyTelegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return { channel: "telegram", skipped: true };
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }),
  });
  return { channel: "telegram", ok: response.ok };
}

async function notifyEmail(env, subject, text) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL_TO || !env.NOTIFY_EMAIL_FROM) return { channel: "email", skipped: true };
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: env.NOTIFY_EMAIL_FROM,
      to: [env.NOTIFY_EMAIL_TO],
      subject,
      text,
      html: `<pre style="white-space:pre-wrap;font-family:system-ui">${htmlEscape(text)}</pre>`,
    }),
  });
  return { channel: "email", ok: response.ok };
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.TURNSTILE_SECRET_KEY) return json({ ok: false, message: "管理员尚未配置验证码密钥。" }, 503);
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 20_000) return json({ ok: false, message: "提交内容过大。" }, 413);
    let data;
    try { data = await readForm(request); }
    catch (error) {
      if (error.status === 413) return json({ ok: false, message: "提交内容过大。" }, 413);
      return json({ ok: false, message: "表单格式无效，请刷新后重试。" }, 400);
    }
    if (clean(data.get("website"), 200)) return json({ ok: true, message: "提交成功。" });

    const type = clean(data.get("form_type"), 30) || "contact";
    if (!["contact", "newsletter"].includes(type)) return json({ ok: false, message: "不支持的表单类型。" }, 400);
    const name = clean(data.get("name") || data.get("contact_name"), 60);
    const email = clean(data.get("email") || data.get("contact_email") || data.get("mc_email"), 120);
    const message = clean(data.get("message") || data.get("contact_message"), 3000);
    const token = clean(data.get("cf-turnstile-response"), 4096);
    if (!emailOk(email)) return json({ ok: false, message: "请输入正确的邮箱地址。" }, 400);
    if (type === "contact" && (!name || !message)) return json({ ok: false, message: "请完整填写姓名和留言。" }, 400);

    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (!(await verifyTurnstile(env.TURNSTILE_SECRET_KEY, token, ip))) return json({ ok: false, message: "验证码未通过，请重试。" }, 400);

    const submittedAt = new Date().toISOString();
    const text = [
      type === "contact" ? "网站收到新留言" : "网站收到新订阅",
      `类型：${type}`,
      name ? `姓名：${name}` : "",
      `邮箱：${email}`,
      message ? `留言：${message}` : "",
      `页面：${clean(data.get("page"), 300)}`,
      `时间：${submittedAt}`,
    ].filter(Boolean).join("\n");
    const settled = await Promise.allSettled([notifyTelegram(env, text), notifyEmail(env, type === "contact" ? "网站新留言" : "网站新订阅", text)]);
    const results = settled.map(result => result.status === "fulfilled" ? result.value : { skipped: false, ok: false });
    const configured = results.filter(result => !result.skipped);
    if (!configured.length) return json({ ok: false, message: "管理员尚未配置通知渠道。" }, 503);
    if (!configured.some(result => result.ok)) return json({ ok: false, message: "通知发送失败，请稍后重试。" }, 502);
    return json({ ok: true, message: "提交成功，我们会尽快联系您。" });
  } catch (error) {
    console.error("contact function error (details omitted to protect credentials)");
    return json({ ok: false, message: "服务暂时不可用，请稍后重试。" }, 500);
  }
}

export function onRequest() {
  return json({ ok: false, message: "仅支持 POST 请求。" }, 405);
}
