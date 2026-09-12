#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { loadPlaywright, launchChromium } from "./lib/playwright-loader.mjs";

const outFile = path.resolve(process.argv[2] || "RECON/e2e-acceptance.json");
const base = process.argv[3] || "http://127.0.0.1:8124";
const pw = loadPlaywright();
const browser = await launchChromium(pw.chromium);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const results = [];
const network = [];

function record(pageName, name, pass, details = {}) {
  results.push({ page: pageName, name, pass: Boolean(pass), details });
}

async function open(pageName, url, viewport = { width: 1440, height: 900 }) {
  const page = await context.newPage();
  await page.setViewportSize(viewport);
  page.on("response", (response) => network.push({
    page: pageName,
    url: response.url(),
    status: response.status(),
    type: response.request().resourceType(),
    local: response.url().startsWith(base),
  }));
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(800);
  return page;
}

async function submitThroughSiteHandler(form) {
  await form.evaluate((el) => el.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
}

async function testSharedForms(page, pageName) {
  if (await page.locator("#contact-form").count()) {
    await page.locator("#contact-form").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.evaluate(() => dispatchEvent(new Event("scroll")));
    await page.waitForTimeout(700);
    await submitThroughSiteHandler(page.locator("#contact-form"));
    let text = await page.locator("#contact-result").innerText();
    record(pageName, "contact-empty-name", text.includes("请输入您的姓名"), { text });

    await page.fill("#contact_name", "Test User");
    await page.fill("#contact_email", "invalid");
    await page.fill("#contact_message", "Test message");
    await submitThroughSiteHandler(page.locator("#contact-form"));
    text = await page.locator("#contact-result").innerText();
    record(pageName, "contact-invalid-email", text.includes("邮箱格式不正确"), { text });

    await page.fill("#contact_email", "test@example.com");
    await submitThroughSiteHandler(page.locator("#contact-form"));
    text = await page.locator("#contact-result").innerText();
    const cleared = await page.locator("#contact_name").inputValue() === "";
    record(pageName, "contact-success-reset", text.includes("我们已收到您的请求") && cleared, { text, cleared });
  }

  if (await page.locator("#mc-form").count()) {
    await page.locator("#mc-form").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.evaluate(() => dispatchEvent(new Event("scroll")));
    await page.waitForTimeout(700);
    await submitThroughSiteHandler(page.locator("#mc-form"));
    let text = await page.locator("#mc-result").innerText();
    record(pageName, "newsletter-empty-email", text.includes("请输入您的邮箱地址"), { text });
    await page.fill('#mc-form [name="mc_email"]', "invalid");
    await submitThroughSiteHandler(page.locator("#mc-form"));
    text = await page.locator("#mc-result").innerText();
    record(pageName, "newsletter-invalid-email", text.includes("邮箱格式不正确"), { text });
    await page.fill('#mc-form [name="mc_email"]', "test@example.com");
    await submitThroughSiteHandler(page.locator("#mc-form"));
    text = await page.locator("#mc-result").innerText();
    record(pageName, "newsletter-success", text.includes("我们已收到您的请求"), { text });
  }
}

{
  const page = await open("home", `${base}/`);
  record("home", "title", (await page.title()).includes("APRIL-四月"), { title: await page.title() });
  record("home", "section-count", await page.locator("section").count() === 19, { count: await page.locator("section").count() });
  record("home", "carousels-mounted", await page.locator(".owl-stage").count() >= 4, { stages: await page.locator(".owl-stage").count() });

  await page.evaluate(() => { scrollTo(0, 700); dispatchEvent(new Event("scroll")); });
  await page.waitForTimeout(600);
  const navClass = await page.locator(".navbar-sticky").getAttribute("class");
  const topVisible = await page.locator(".zero-scrolltop").evaluate((el) => getComputedStyle(el).display !== "none");
  record("home", "sticky-nav", navClass?.includes("sticky-active"), { navClass });
  record("home", "back-to-top-visible", topVisible);

  await page.evaluate(() => scrollTo(0, 0));
  const faq = page.locator('a[href="#collapse2"]').first();
  await faq.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.evaluate(() => dispatchEvent(new Event("scroll")));
  await page.waitForTimeout(700);
  const wasOpen = (await page.locator("#collapse2").getAttribute("class"))?.includes("show");
  await faq.click(); await page.waitForTimeout(500);
  const closed = !(await page.locator("#collapse2").getAttribute("class"))?.includes("show");
  await faq.click(); await page.waitForTimeout(500);
  const reopened = (await page.locator("#collapse2").getAttribute("class"))?.includes("show");
  record("home", "faq-toggle-cycle", wasOpen && closed && reopened, { wasOpen, closed, reopened });

  await page.locator(".video-popup").evaluate((el) => el.click());
  await page.waitForTimeout(700);
  const popupVisible = await page.locator(".mfp-wrap").count() > 0;
  const popupSrc = popupVisible ? await page.locator(".mfp-iframe").getAttribute("src").catch(() => "") : "";
  record("home", "video-popup", popupVisible && String(popupSrc).includes("aprapp-video.mp4"), { popupVisible, popupSrc });
  if (popupVisible) await page.keyboard.press("Escape");
  await testSharedForms(page, "home");
  const chatHandlers = await page.locator('button:has-text("咨询详情"), button:has-text("与在线客服聊天")').evaluateAll((els) => els.map((el) => el.getAttribute("onclick") || ""));
  record("home", "crisp-chat-handler-present", chatHandlers.length === 2 && chatHandlers.every((value) => value.includes("openCrispChat")), { chatHandlers });
  await page.close();
}

{
  const page = await open("home-mobile", `${base}/`, { width: 390, height: 844 });
  await page.locator(".navbar-toggler").click(); await page.waitForTimeout(500);
  const expanded = await page.locator(".navbar-toggler").getAttribute("aria-expanded");
  const collapseClass = await page.locator("#navbarCollapse").getAttribute("class");
  record("home-mobile", "mobile-menu-open", expanded === "true" && collapseClass?.includes("show"), { expanded, collapseClass });
  await page.locator(".navbar-toggler").click(); await page.waitForTimeout(500);
  const collapsed = await page.locator(".navbar-toggler").getAttribute("aria-expanded");
  record("home-mobile", "mobile-menu-close", collapsed === "false", { collapsed });
  await page.close();
}

{
  const page = await open("premium", `${base}/premium/index.html`);
  record("premium", "pricing-plans", await page.locator(".wrapper.first, .wrapper.second, .wrapper.third").count() >= 3 || (await page.locator('a:has-text("Buy Now")').count()) === 3, { buyButtons: await page.locator('a:has-text("Buy Now")').count() });
  const handlers = await page.locator('a:has-text("Buy Now"), a:has-text("立刻联系我们")').evaluateAll((els) => els.map((el) => el.getAttribute("onclick") || ""));
  record("premium", "crisp-chat-handler-present", handlers.length >= 4 && handlers.every((value) => value.includes("openCrispChat")), { handlers });
  await submitThroughSiteHandler(page.locator("#mc-form-premium"));
  let text = await page.locator("#mc-result-premium").innerText();
  record("premium", "newsletter-empty-email", text.includes("请输入您的邮箱地址"), { text });
  await page.fill('#mc-form-premium [name="email"]', "invalid");
  await submitThroughSiteHandler(page.locator("#mc-form-premium"));
  text = await page.locator("#mc-result-premium").innerText();
  record("premium", "newsletter-invalid-email", text.includes("邮箱格式不正确"), { text });
  await page.fill('#mc-form-premium [name="email"]', "test@example.com");
  await submitThroughSiteHandler(page.locator("#mc-form-premium"));
  text = await page.locator("#mc-result-premium").innerText();
  record("premium", "newsletter-success", text.includes("我们已收到您的请求"), { text });
  await page.evaluate(() => { scrollTo(0, document.body.scrollHeight); dispatchEvent(new Event("scroll")); });
  await page.waitForTimeout(700);
  const topClass = await page.locator(".cd-top").getAttribute("class");
  record("premium", "back-to-top-state", topClass?.includes("cd-is-visible"), { topClass });
  await page.close();
}

{
  const page = await open("statistics", `${base}/2020-statistics.html`);
  const reportImages = await page.locator('img[src*="StatisticalReport_"]').count();
  record("statistics", "all-report-images", reportImages === 16, { reportImages });
  await testSharedForms(page, "statistics");
  await page.locator(".video-popup").evaluate((el) => el.click()); await page.waitForTimeout(700);
  const popupVisible = await page.locator(".mfp-wrap").count() > 0;
  record("statistics", "video-popup", popupVisible);
  if (popupVisible) await page.keyboard.press("Escape");
  await page.close();
}

await browser.close();
const localFailures = network.filter((item) => item.local && item.status >= 400);
record("network", "all-local-assets-successful", localFailures.length === 0, { localFailures });
const output = {
  capturedAt: new Date().toISOString(),
  base,
  totals: { checks: results.length, passed: results.filter((r) => r.pass).length, failed: results.filter((r) => !r.pass).length },
  results,
  network: { responses: network.length, localResponses: network.filter((r) => r.local).length, localFailures },
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(output, null, 2));
console.log(JSON.stringify(output.totals));
for (const failure of results.filter((r) => !r.pass)) console.log(`FAIL ${failure.page}: ${failure.name} ${JSON.stringify(failure.details)}`);
process.exitCode = output.totals.failed ? 1 : 0;
