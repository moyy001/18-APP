(function () {
  "use strict";
  var selectors = ["#contact-form", "#mc-form", "#mc-form-premium"];
  var resultSelectors = { "contact-form": "#contact-result", "mc-form": "#mc-result", "mc-form-premium": "#mc-result-premium" };

  function loadTurnstileIfConfigured() {
    var widget = document.querySelector('.cf-turnstile[data-sitekey]');
    var siteKey = widget && widget.getAttribute("data-sitekey");
    if (!siteKey || siteKey === "YOUR_TURNSTILE_SITE_KEY" || document.querySelector('script[data-aprapp-turnstile="true"]')) return;

    var script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.defer = true;
    script.setAttribute("data-cfasync", "false");
    script.setAttribute("data-aprapp-turnstile", "true");
    document.head.appendChild(script);
  }

  loadTurnstileIfConfigured();

  function resultElement(form) {
    return document.querySelector(resultSelectors[form.id] || "");
  }
  function show(form, message, success) {
    var target = resultElement(form);
    if (!target) return;
    target.innerHTML = '<p class="form-status-message" style="color:' + (success ? "#b7f7bd" : "#ffe0e0") + ';margin-top:8px">' + message + "</p>";
  }
  function resetTurnstile(form) {
    var widget = form.querySelector(".cf-turnstile");
    if (widget && window.turnstile) window.turnstile.reset();
  }
  async function submit(form) {
    var button = form.querySelector('[type="submit"]');
    var original = button && (button.value || button.textContent);
    var data = new FormData(form);
    data.set("form_type", form.id === "contact-form" ? "contact" : "newsletter");
    data.set("page", location.href);
    if (button) { button.disabled = true; if (button.tagName === "INPUT") button.value = "提交中…"; else button.textContent = "提交中…"; }
    show(form, "正在安全提交，请稍候…", true);
    try {
      var response = await fetch("/api/contact", { method: "POST", body: data, headers: { accept: "application/json" } });
      var payload = await response.json().catch(function () { return {}; });
      if (!response.ok || !payload.ok) throw new Error(payload.message || "提交失败，请稍后重试。");
      form.reset();
      resetTurnstile(form);
      show(form, payload.message || "提交成功，我们会尽快联系您。", true);
    } catch (error) {
      resetTurnstile(form);
      show(form, error.message || "提交失败，请稍后重试。", false);
    } finally {
      if (button) { button.disabled = false; if (button.tagName === "INPUT") button.value = original; else button.textContent = original; }
    }
  }
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!selectors.some(function (selector) { return form.matches(selector); })) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    submit(form);
  }, true);
})();
