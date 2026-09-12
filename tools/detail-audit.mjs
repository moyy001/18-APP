#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { loadPlaywright, launchChromium } from "./lib/playwright-loader.mjs";

const base = process.argv[2] || "http://127.0.0.1:8124";
const outFile = path.resolve(process.argv[3] || "RECON/detail-audit.json");
const routes = ["/", "/premium/index.html", "/2020-statistics.html"];
const viewports = [{ name: "desktop", width: 1440, height: 900 }, { name: "tablet", width: 768, height: 900 }, { name: "mobile", width: 390, height: 844 }];
const pw = loadPlaywright();
const browser = await launchChromium(pw.chromium);
const report = { capturedAt: new Date().toISOString(), base, pages: [], failures: [] };

for (const route of routes) {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const consoleErrors = [], pageErrors = [], failedRequests = [], badResponses = [];
    page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
    page.on("pageerror", e => pageErrors.push(String(e)));
    page.on("requestfailed", r => failedRequests.push({ url: r.url(), error: r.failure()?.errorText || "" }));
    page.on("response", r => { if (r.url().startsWith(base) && r.status() >= 400) badResponses.push({ url: r.url(), status: r.status() }); });
    await page.goto(base + route, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const facts = await page.evaluate(() => {
      const duplicateIds = Object.entries(Array.from(document.querySelectorAll("[id]")).reduce((a, e) => ((a[e.id] ||= 0), a[e.id]++, a), {})).filter(([, n]) => n > 1);
      const images = Array.from(document.images).map(i => ({ src: i.currentSrc || i.src, complete: i.complete, naturalWidth: i.naturalWidth, naturalHeight: i.naturalHeight, alt: i.getAttribute("alt") }));
      const localAnchors = Array.from(document.querySelectorAll('a[href^="#"]')).map(a => a.getAttribute("href")).filter(h => h && h !== "#");
      const missingAnchors = [...new Set(localAnchors.filter(h => !document.getElementById(decodeURIComponent(h.slice(1)))) )];
      const externalLinks = [...new Set(Array.from(document.links).map(a => a.href).filter(h => /^https?:/.test(h) && !h.startsWith(location.origin)))];
      const overflowing = Array.from(document.querySelectorAll("body *")).filter(e => {
        const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 2 || r.left < -2);
      }).slice(0, 30).map(e => ({ tag: e.tagName, id: e.id, class: String(e.className || "").slice(0, 100), rect: e.getBoundingClientRect().toJSON() }));
      return {
        title: document.title, lang: document.documentElement.lang,
        description: document.querySelector('meta[name="description"]')?.content || "",
        canonical: document.querySelector('link[rel="canonical"]')?.href || "",
        metaViewport: document.querySelector('meta[name="viewport"]')?.content || "",
        headings: { h1: document.querySelectorAll("h1").length, h2: document.querySelectorAll("h2").length },
        forms: Array.from(document.forms).map(f => ({ id: f.id, action: f.action, method: f.method, controls: f.elements.length })),
        duplicateIds, missingAnchors, externalLinks,
        images: { total: images.length, broken: images.filter(i => i.complete && !i.naturalWidth), emptyAlt: images.filter(i => i.alt === "").length, missingAlt: images.filter(i => i.alt === null).length },
        fonts: [...document.fonts].map(f => ({ family: f.family, weight: f.weight, status: f.status })),
        animations: document.getAnimations({ subtree: true }).length,
        scroll: { width: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, height: document.documentElement.scrollHeight },
        overflowing
      };
    });
    const item = { route, viewport: viewport.name, ...facts, consoleErrors, pageErrors, failedRequests, badResponses };
    report.pages.push(item);
    if (facts.images.broken.length || facts.missingAnchors.length || pageErrors.length || badResponses.length || facts.scroll.width > facts.scroll.clientWidth + 2) report.failures.push({ route, viewport: viewport.name, images: facts.images.broken, missingAnchors: facts.missingAnchors, pageErrors, badResponses, scroll: facts.scroll });
    await context.close();
  }
}
await browser.close();
report.summary = { cases: report.pages.length, failures: report.failures.length, consoleErrors: report.pages.reduce((n, p) => n + p.consoleErrors.length, 0), pageErrors: report.pages.reduce((n, p) => n + p.pageErrors.length, 0), failedRequests: report.pages.reduce((n, p) => n + p.failedRequests.length, 0), badLocalResponses: report.pages.reduce((n, p) => n + p.badResponses.length, 0) };
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
