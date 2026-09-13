const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

const clean = (value, max) => String(value || "").trim().slice(0, max);
const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const htmlEscape = (value) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

async function handleContact(request, env) {
  if (!env.TURNSTILE_SECRET_KEY) return json({ ok: false, message: "管理员尚未配置验证码密钥。" }, 503);
  if (Number(request.headers.get("content-length") || 0) > 20_000) return json({ ok: false, message: "提交内容过大。" }, 413);
  let data;
  try { data = await request.formData(); }
  catch { return json({ ok: false, message: "表单格式无效，请刷新后重试。" }, 400); }
  if (clean(data.get("website"), 200)) return json({ ok: true, message: "提交成功。" });
  const type = clean(data.get("form_type"), 30) || "contact";
  if (!["contact", "newsletter"].includes(type)) return json({ ok: false, message: "不支持的表单类型。" }, 400);
  const name = clean(data.get("name") || data.get("contact_name"), 60);
  const email = clean(data.get("email") || data.get("contact_email") || data.get("mc_email"), 120);
  const message = clean(data.get("message") || data.get("contact_message"), 3000);
  if (!emailOk(email) || (type === "contact" && (!name || !message))) return json({ ok: false, message: "请完整填写正确的信息。" }, 400);

  const verifyBody = new FormData();
  verifyBody.append("secret", env.TURNSTILE_SECRET_KEY);
  verifyBody.append("response", clean(data.get("cf-turnstile-response"), 4096));
  verifyBody.append("remoteip", request.headers.get("CF-Connecting-IP") || "");
  const verify = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: verifyBody, signal: AbortSignal.timeout(10_000) });
  if (!verify.ok || !(await verify.json()).success) return json({ ok: false, message: "验证码未通过，请重试。" }, 400);

  const text = [type === "contact" ? "网站收到新留言" : "网站收到新订阅", `类型：${type}`, name ? `姓名：${name}` : "", `邮箱：${email}`, message ? `留言：${message}` : "", `页面：${clean(data.get("page"), 300)}`, `时间：${new Date().toISOString()}`].filter(Boolean).join("\n");
  const jobs = [];
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) jobs.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", signal: AbortSignal.timeout(10_000), headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true }) }));
  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL_TO && env.NOTIFY_EMAIL_FROM) jobs.push(fetch("https://api.resend.com/emails", { method: "POST", signal: AbortSignal.timeout(10_000), headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ from: env.NOTIFY_EMAIL_FROM, to: [env.NOTIFY_EMAIL_TO], subject: type === "contact" ? "网站新留言" : "网站新订阅", text, html: `<pre style="white-space:pre-wrap;font-family:system-ui">${htmlEscape(text)}</pre>` }) }));
  if (!jobs.length) return json({ ok: false, message: "管理员尚未配置通知渠道。" }, 503);
  const results = await Promise.allSettled(jobs);
  if (!results.some(result => result.status === "fulfilled" && result.value.ok)) return json({ ok: false, message: "通知发送失败，请稍后重试。" }, 502);
  return json({ ok: true, message: "提交成功，我们会尽快联系您。" });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") return json({ ok: false, message: "仅支持 POST 请求。" }, 405);
      try { return await handleContact(request, env); }
      catch { console.error("contact function error (details omitted to protect credentials)"); return json({ ok: false, message: "服务暂时不可用，请稍后重试。" }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
