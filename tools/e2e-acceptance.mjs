#!/usr/bin/env node
// Local regression only. Third-party services and form delivery are simulated.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createVpsServer } from "../vps/server.mjs";
import { loadPlaywright, launchChromium } from "./lib/playwright-loader.mjs";

const outFile = path.resolve(process.argv[2] || "RECON/e2e-acceptance.json");
let server, browser;
const results = [], networkFailures = [], pageErrors = [];
function record(name, pass, details = {}) { results.push({ name, pass: Boolean(pass), details }); }
try {
  let base = process.argv[3];
  if (!base) {
    server = createVpsServer({ env: {} });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    base = "http://127.0.0.1:" + server.address().port;
  }
  if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname)) throw new Error("E2E accepts only a local server.");
  browser = await launchChromium(loadPlaywright().chromium);
  const context = await browser.newContext();
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin === new URL(base).origin) return route.continue();
    if (route.request().url() === "https://client.crisp.chat/l.js") return route.fulfill({ status: 200, contentType: "application/javascript", body: "/* SDK omitted: inspect native command queue. */" });
    return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>Simulated external service</title>" });
  });
  for (const route of ["/", "/premium/", "/2020-statistics"]) {
    for (const width of [1440, 768, 390]) {
      const page = await context.newPage();
      const label = route + "@" + width;
      page.on("pageerror", error => pageErrors.push({ label, message: error.message }));
      page.on("response", response => {
        if (response.url().startsWith(base) && response.status() >= 400 && !response.url().includes("/api/contact")) networkFailures.push({ label, url: response.url(), status: response.status() });
      });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(base + route, { waitUntil: "load" });
      // Scroll through animation/lazy-load sections before checking visible content.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 650) {
          scrollTo(0, y); await new Promise(resolve => setTimeout(resolve, 25));
        }
        scrollTo(0, 0);
      });
      await page.waitForTimeout(350);
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        brokenImages: [...document.images].filter(img => img.currentSrc && img.complete && !img.naturalWidth).map(img => img.currentSrc),
        title: document.title
      }));
      record(label + " layout and images", !layout.overflow && !layout.brokenImages.length && Boolean(layout.title), layout);
      if (route === "/") {
        record(label + " carousels", await page.locator(".owl-stage").count() >= 4);
        const faq = page.locator('a[href="#collapse2"]');
        const before = await page.locator("#collapse2").evaluate(el => el.classList.contains("show"));
        await faq.click(); await page.waitForTimeout(400);
        const after = await page.locator("#collapse2").evaluate(el => el.classList.contains("show"));
        await faq.click(); await page.waitForTimeout(400);
        record(label + " FAQ toggle", before !== after && before === await page.locator("#collapse2").evaluate(el => el.classList.contains("show")));
        if (width === 390) {
          await page.evaluate(() => scrollTo(0, 0));
          const menu = page.locator(".navbar-toggler");
          await menu.click(); await page.waitForTimeout(350);
          record(label + " mobile menu opens", await menu.getAttribute("aria-expanded") === "true");
          await menu.click(); await page.waitForTimeout(350);
          record(label + " mobile menu closes", await menu.getAttribute("aria-expanded") === "false");
        }
      }
      if (route === "/2020-statistics") record(label + " report images", await page.locator('img[src*="StatisticalReport_"]').count() === 16);
      if (route === "/premium/") record(label + " three plans", await page.getByText("Buy Now", { exact: true }).count() === 3);
      if (await page.locator(".video-popup").count()) {
        await page.locator(".video-popup").click(); await page.locator(".mfp-iframe").waitFor();
        record(label + " local video popup", (await page.locator(".mfp-iframe").getAttribute("src")).includes("aprapp-video.mp4"));
        await page.keyboard.press("Escape");
      }
      let chatCommandsWork = true;
      for (const button of await page.locator("[onclick*='chat:open']").all()) {
        const before = await page.evaluate(() => window.$crisp.length);
        await button.click();
        chatCommandsWork &&= await page.evaluate(before => window.$crisp.length === before + 1 && window.$crisp.at(-1)[1] === "chat:open", before);
      }
      record(label + " native SDK ID and button queue (SDK omitted)", chatCommandsWork &&
        await page.locator('script[src="https://client.crisp.chat/l.js"]').count() === 1 &&
        await page.locator("#aprapp-crisp-root, #aprapp-crisp-frame").count() === 0 &&
        await page.evaluate(() => window.CRISP_WEBSITE_ID === "08441863-8c02-4e0a-8c29-ad0b0dc1e03b"));
      await page.evaluate(() => scrollTo(0, 0));
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      await page.screenshot({ path: path.join(path.dirname(outFile), "repair-" + (route.replaceAll("/", "") || "home") + "-" + width + ".png") });

      if (width === 1440) {
        let mode = "success", calls = 0, lastBody = "";
        await page.route("**/api/contact", async interception => {
          calls++; lastBody = interception.request().postData() || "";
          await new Promise(resolve => setTimeout(resolve, 80));
          await interception.fulfill({ status: mode === "failure" ? 502 : 200, contentType: "application/json", body: JSON.stringify(mode === "failure" ? { ok: false, message: "通知暂时失败" } : { ok: true, message: "提交成功" }) });
        });
        const forms = await page.locator("#contact-form, #mc-form, #mc-form-premium").all();
        for (const form of forms) {
          const id = await form.getAttribute("id");
          const result = page.locator(id === "contact-form" ? "#contact-result" : id === "mc-form" ? "#mc-result" : "#mc-result-premium");
          const submit = () => form.evaluate(el => el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
          const fill = async () => {
            if (id === "contact-form") {
              await form.locator('[name="contact_name"]').fill("Local test");
              await form.locator('[name="contact_message"]').fill("Do not deliver: regression simulation");
            }
            await form.locator('[name="contact_email"], [name="mc_email"], [name="email"]').fill("test@example.invalid");
          };
          await fill(); const before = calls;
          await submit();
          record(id + route + " unconfigured keeps input", (await result.innerText()).includes("暂未开放") && calls === before);
        }
        // Stub only the third-party widget API. Execute the production submit script unchanged.
        await page.evaluate(() => {
          window.__resetWidgets = [];
          window.turnstile = {
            render(container) {
              const form = container.closest("form");
              const input = document.createElement("input");
              input.type = "hidden"; input.name = "cf-turnstile-response"; input.value = "TEST_ONLY";
              form.appendChild(input);
              return form.id;
            },
            reset(id) { window.__resetWidgets.push(id); }
          };
          document.querySelectorAll(".cf-turnstile").forEach(el => el.setAttribute("data-sitekey", "TEST_ONLY"));
          window.aprappTurnstileReady();
        });
        for (const form of forms) {
          const id = await form.getAttribute("id");
          const result = page.locator(id === "contact-form" ? "#contact-result" : id === "mc-form" ? "#mc-result" : "#mc-result-premium");
          const email = form.locator('[name="contact_email"], [name="mc_email"], [name="email"]');
          const submit = () => form.evaluate(el => el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
          await email.fill("invalid"); const before = calls; await submit();
          record(id + route + " invalid email blocked", (await result.innerText()).includes("邮箱格式") && calls === before);
          await email.fill("test@example.invalid"); mode = "failure"; await submit();
          await result.getByText('通知暂时失败', { exact: true }).waitFor();
          record(id + route + " backend error preserves input", await email.inputValue() === "test@example.invalid" && (await result.innerText()).includes("通知暂时失败"));
          mode = "success"; const count = calls;
          await submit(); await submit();
          await result.getByText('提交成功', { exact: true }).waitFor();
          record(id + route + " confirmed success and single request", await email.inputValue() === "" && calls === count + 1 && lastBody.includes(id === "contact-form" ? "contact" : "newsletter"));
          record(id + route + " own widget reset", await page.evaluate(id => window.__resetWidgets.slice(-1)[0] === id, id));
        }
      }
      await page.close();
    }
  }
  record("no local resource errors", networkFailures.length === 0, { networkFailures });
  record("no page JavaScript errors", pageErrors.length === 0, { pageErrors });
} finally {
  await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}
const totals = { checks: results.length, passed: results.filter(r => r.pass).length, failed: results.filter(r => !r.pass).length };
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ capturedAt: new Date().toISOString(), totals, results, limitations: ["Local browser only", "External services and form responses simulated; native SDK omitted for command queue assertions", "No live messages sent", "Does not certify native Crisp connectivity or Linux deployment"] }, null, 2));
console.log(JSON.stringify(totals));
for (const result of results.filter(r => !r.pass)) console.log("FAIL", result.name, result.details);
assert.equal(totals.failed, 0, "Browser regressions must pass");
