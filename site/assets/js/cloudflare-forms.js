(function () {
  "use strict";
  var selectors = ["#contact-form", "#mc-form", "#mc-form-premium"];
  var resultSelectors = { "contact-form": "#contact-result", "mc-form": "#mc-result", "mc-form-premium": "#mc-result-premium" };
  var widgets = new WeakMap();
  var pending = new WeakSet();
  var forms = Array.from(document.querySelectorAll(selectors.join(",")));

  function show(form, message, state) {
    var target = document.querySelector(resultSelectors[form.id]);
    if (!target) return;
    var paragraph = document.createElement("p");
    paragraph.className = "form-status-message";
    paragraph.style.cssText = "color:" + (form.id === "mc-form-premium" ? (state === "error" ? "#a82020" : "#186b32") : (state === "error" ? "#ffe0e0" : "#b7f7bd")) + ";margin-top:8px";
    paragraph.textContent = message;
    target.dataset.state = state;
    target.replaceChildren(paragraph);
  }
  function siteKey(form) {
    var widget = form.querySelector(".cf-turnstile");
    var key = widget && widget.getAttribute("data-sitekey");
    return key && key !== "YOUR_TURNSTILE_SITE_KEY" ? key : "";
  }
  function resetTurnstile(form) {
    var id = widgets.get(form);
    if (id === undefined || !window.turnstile) return;
    // Widget errors must never turn a confirmed submission into a false failure.
    try { window.turnstile.reset(id); } catch (_) { /* Reload to recover the widget. */ }
  }
  forms.forEach(function (form) {
    form.noValidate = true;
    var target = document.querySelector(resultSelectors[form.id]);
    if (target) { target.setAttribute("role", "status"); target.setAttribute("aria-live", "polite"); }
  });
  window.aprappTurnstileReady = function () {
    forms.forEach(function (form) {
      if (!siteKey(form) || widgets.has(form)) return;
      try {
        widgets.set(form, window.turnstile.render(form.querySelector(".cf-turnstile"), {
          sitekey: siteKey(form),
          "error-callback": function () { show(form, "验证暂时不可用，请稍后重试或联系在线客服。", "error"); },
          "expired-callback": function () { resetTurnstile(form); }
        }));
      } catch (_) { show(form, "验证加载失败，请刷新后重试。", "error"); }
    });
  };
  if (forms.some(siteKey)) {
    var script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=aprappTurnstileReady";
    script.async = true;
    script.defer = true;
    script.setAttribute("data-cfasync", "false");
    script.setAttribute("data-aprapp-turnstile", "true");
    script.onerror = function () { forms.filter(siteKey).forEach(function (form) { show(form, "验证加载失败，请刷新后重试。", "error"); }); };
    document.head.appendChild(script);
  }
  function field(data, names) {
    for (var i = 0; i < names.length; i += 1) {
      var value = data.get(names[i]);
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
  }
  async function submit(form) {
    if (pending.has(form)) return;
    var data = new FormData(form);
    var contact = form.id === "contact-form";
    var email = field(data, ["email", "contact_email", "mc_email"]);
    var error = contact && !field(data, ["name", "contact_name"]) ? "请输入您的姓名。"
      : !email ? "请输入您的邮箱地址。"
      : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "邮箱格式不正确，请检查后重新输入。"
      : contact && !field(data, ["message", "contact_message"]) ? "请输入您的留言内容。"
      : !siteKey(form) ? "留言暂未开放，请联系在线客服；您填写的内容已保留。"
      : !field(data, ["cf-turnstile-response"]) ? "请先完成验证码，再提交。" : "";
    if (error) { show(form, error, "error"); return; }
    var button = form.querySelector('[type="submit"]');
    var original = button && (button.tagName === "INPUT" ? button.value : button.textContent);
    data.set("form_type", contact ? "contact" : "newsletter");
    data.set("page", location.href);
    pending.add(form);
    form.setAttribute("aria-busy", "true");
    if (button) { button.disabled = true; if (button.tagName === "INPUT") button.value = "提交中…"; else button.textContent = "提交中…"; }
    show(form, "正在安全提交，请稍候…", "pending");
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 25000);
    try {
      var response = await fetch("/api/contact", { method: "POST", body: data, signal: controller.signal, headers: { accept: "application/json" } });
      var payload = await response.json().catch(function () { return {}; });
      if (!response.ok || payload.ok !== true) throw new Error(typeof payload.message === "string" ? payload.message : "提交失败，请稍后重试。");
      form.reset();
      show(form, typeof payload.message === "string" ? payload.message : "提交成功，我们会尽快联系您。", "success");
    } catch (error) {
      show(form, controller.signal.aborted ? "请求超时，暂未确认是否送达。内容已保留，请稍后确认或联系在线客服。" : error.message || "提交失败，请稍后重试。", "error");
    } finally {
      clearTimeout(timeout);
      resetTurnstile(form);
      pending.delete(form);
      form.removeAttribute("aria-busy");
      if (button) { button.disabled = false; if (button.tagName === "INPUT") button.value = original; else button.textContent = original; }
    }
  }
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!forms.includes(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    submit(form);
  }, true);
})();
