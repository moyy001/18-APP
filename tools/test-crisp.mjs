import { loadPlaywright, launchChromium } from "./lib/playwright-loader.mjs";

const base = process.argv[2] || "http://127.0.0.1:8125";
if (!["127.0.0.1", "localhost", "[::1]"].includes(new URL(base).hostname)) throw new Error("Local tests only.");
const pw = loadPlaywright();
const browser = await launchChromium(pw.chromium);
const context = await browser.newContext();
const pages = ["/", "/premium/index.html", "/2020-statistics.html"];
const results = [];

for (const path of pages) {
  const page = await context.newPage();
  await page.route("https://client.crisp.chat/**", (route) => route.abort());
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  const button = page.locator("[onclick*='chat:open']").first();
  await button.click();
  const queued = await page.evaluate(() => Array.isArray(window.$crisp) && window.$crisp.some(command => command?.[0] === "do" && command?.[1] === "chat:open"));
  const nativeOnly = await page.locator('script[src="https://client.crisp.chat/l.js"]').count() === 1 &&
    await page.locator("#aprapp-crisp-root, #aprapp-crisp-frame").count() === 0;
  results.push({ path, buttons: await page.locator("[onclick*='chat:open']").count(), queued, nativeOnly, errors });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
if (results.some((item) => !item.queued || !item.nativeOnly || item.errors.length)) process.exitCode = 1;
