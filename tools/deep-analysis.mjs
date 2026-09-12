#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { loadPlaywright, launchChromium } from "./lib/playwright-loader.mjs";

const outDir = process.argv[2];
const urls = process.argv.slice(3);
if (!outDir || urls.length === 0) {
  console.error("Usage: node deep-analysis.mjs <out-dir> <url> [...url]");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(outDir, "dom"), { recursive: true });

const slugFor = (url) => {
  const u = new URL(url);
  const p = u.pathname === "/" ? "home" : u.pathname.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-");
  return p || "home";
};

const playwright = loadPlaywright();
const browser = await launchChromium(playwright.chromium);
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const results = [];

for (const url of urls) {
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
  await page.evaluate(() => {
    const freeze = () => document.querySelectorAll("video").forEach((v) => v.pause());
    freeze();
    window.__cloneFreeze = setInterval(freeze, 400);
    window.__cloneMutations = [];
    new MutationObserver((entries) => entries.forEach((m) => {
      const el = m.target;
      window.__cloneMutations.push({
        tag: el.tagName || "",
        id: el.id || "",
        className: String(el.className || "").slice(0, 160),
        attribute: m.attributeName || "",
      });
    })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class", "style", "src"] });
    scrollTo(0, 0);
  });
  await page.waitForTimeout(800);

  const html = await page.evaluate(() => document.documentElement.outerHTML);
  const slug = slugFor(url);
  fs.writeFileSync(path.join(outDir, "dom", `${slug}.html`), html);

  const staticData = await page.evaluate(() => {
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const txt = (node) => (node?.textContent || "").trim().replace(/\s+/g, " ");
    const rect = (node) => {
      const r = node.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y + scrollY), width: Math.round(r.width), height: Math.round(r.height) };
    };
    const style = (node) => {
      const c = getComputedStyle(node);
      return {
        display: c.display, position: c.position, color: c.color, backgroundColor: c.backgroundColor,
        fontFamily: c.fontFamily, fontSize: c.fontSize, fontWeight: c.fontWeight,
        padding: c.padding, margin: c.margin, borderRadius: c.borderRadius, opacity: c.opacity,
      };
    };
    const resourceEntries = performance.getEntriesByType("resource").map((e) => ({
      url: e.name, type: e.initiatorType, bytes: e.transferSize || 0,
    }));
    const fontFaces = [];
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          if (rule instanceof CSSFontFaceRule) fontFaces.push({
            family: rule.style.getPropertyValue("font-family"),
            weight: rule.style.getPropertyValue("font-weight"),
            style: rule.style.getPropertyValue("font-style"),
            src: rule.style.getPropertyValue("src"),
          });
        }
      } catch {}
    }
    const links = all("a[href]").map((a) => {
      const resolved = new URL(a.getAttribute("href"), location.href);
      return {
        text: txt(a).slice(0, 160), href: resolved.href,
        kind: resolved.origin !== location.origin ? "external" : resolved.hash ? "anchor" : "internal",
        target: a.target || "", download: a.hasAttribute("download"),
      };
    });
    return {
      url: location.href,
      title: document.title,
      lang: document.documentElement.lang || "",
      meta: all("meta").map((m) => ({ name: m.name || m.getAttribute("property") || "", content: m.content || "" })),
      document: { scrollHeight: document.documentElement.scrollHeight, bodyTextChars: (document.body?.innerText || "").length, htmlBytes: document.documentElement.outerHTML.length },
      globals: {
        jquery: window.jQuery?.fn?.jquery || null,
        bootstrap: window.bootstrap?.Tooltip?.VERSION || null,
        wow: Boolean(window.WOW),
        stellar: Boolean(window.jQuery?.fn?.stellar),
        flexslider: Boolean(window.jQuery?.fn?.flexslider),
        carousel: Boolean(window.jQuery?.fn?.owlCarousel),
      },
      sections: all("header,nav,main,section,article,aside,footer").map((el, index) => ({
        index, tag: el.tagName.toLowerCase(), id: el.id || "", className: String(el.className || "").slice(0, 200),
        heading: txt(el.querySelector("h1,h2,h3")).slice(0, 180), textChars: txt(el).length,
        mediaCount: el.querySelectorAll("img,svg,video,canvas").length, rect: rect(el), style: style(el),
      })),
      links,
      uniqueLinks: [...new Set(links.map((l) => l.href))],
      buttons: all("button,[role=button]").map((el) => ({ text: txt(el).slice(0, 160), type: el.type || "", className: String(el.className || ""), disabled: Boolean(el.disabled), rect: rect(el) })),
      forms: all("form").map((form) => ({
        id: form.id || "", action: new URL(form.getAttribute("action") || location.href, location.href).href,
        method: (form.method || "get").toUpperCase(),
        fields: all.call ? Array.from(form.querySelectorAll("input,textarea,select,button")).map((el) => ({
          tag: el.tagName.toLowerCase(), type: el.type || "", name: el.name || "", id: el.id || "",
          required: el.required, placeholder: el.placeholder || "",
        })) : [],
      })),
      dialogs: all("dialog,[role=dialog],.modal,.popup,.lightbox").map((el) => ({ tag: el.tagName.toLowerCase(), id: el.id || "", className: String(el.className || ""), text: txt(el).slice(0, 200) })),
      images: all("img").map((img) => ({ src: img.currentSrc || img.src, srcset: img.srcset || "", alt: img.alt || "", width: img.naturalWidth || 0, height: img.naturalHeight || 0 })),
      videos: all("video,video source").map((v) => ({ src: v.currentSrc || v.src || "", poster: v.poster || "", controls: Boolean(v.controls), autoplay: Boolean(v.autoplay), loop: Boolean(v.loop) })),
      backgroundImages: [...new Set(all("*").map((el) => getComputedStyle(el).backgroundImage).filter((v) => v && v !== "none"))],
      inlineSvgCount: all("svg").length,
      fonts: {
        loaded: Array.from(document.fonts || []).map((f) => ({ family: f.family, weight: f.weight, style: f.style, status: f.status })),
        faces: fontFaces,
        resources: resourceEntries.filter((e) => /\.(woff2?|ttf|otf)(\?|$)/i.test(e.url)),
      },
      resources: resourceEntries,
      scripts: all("script[src]").map((s) => s.src),
      stylesheets: all("link[rel=stylesheet]").map((s) => s.href),
    };
  });

  const scrollStates = [];
  const maxY = Math.max(0, staticData.document.scrollHeight - 900);
  const depths = [0, Math.round(maxY * 0.25), Math.round(maxY * 0.5), Math.round(maxY * 0.75), maxY, Math.round(maxY * 0.5), 0];
  for (const y of depths) {
    await page.evaluate((value) => { scrollTo(0, value); dispatchEvent(new Event("scroll")); }, y);
    await page.waitForTimeout(300);
    scrollStates.push(await page.evaluate(() => {
      const nav = document.querySelector("nav,.navbar,header");
      const top = document.querySelector(".zero-scrolltop,[class*=scrolltop],[class*=back-to-top]");
      const snapshot = (el) => el ? { className: String(el.className || ""), display: getComputedStyle(el).display, opacity: getComputedStyle(el).opacity, position: getComputedStyle(el).position, rect: (() => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) }; })() } : null;
      return { scrollY: Math.round(scrollY), nav: snapshot(nav), backToTop: snapshot(top) };
    }));
  }

  await page.evaluate(() => scrollTo(0, 0));
  const animations = await page.evaluate(() => document.getAnimations({ subtree: true }).map((a) => ({
    target: a.effect?.target ? `${a.effect.target.tagName}.${String(a.effect.target.className || "").slice(0, 100)}` : "",
    timeline: a.timeline?.constructor?.name || "",
    playState: a.playState,
    rangeStart: String(a.rangeStart || ""), rangeEnd: String(a.rangeEnd || ""),
    keyframes: a.effect?.getKeyframes?.().map((k) => Object.fromEntries(Object.entries(k).filter(([key]) => !["computedOffset", "easing", "offset", "composite"].includes(key)))) || [],
  })));
  const mutations = await page.evaluate(() => window.__cloneMutations.slice(0, 1000));
  results.push({ slug, ...staticData, scrollStates, animations, mutations, consoleErrors, pageErrors });
  await page.close();
}

await browser.close();
fs.writeFileSync(path.join(outDir, "deep-analysis.json"), JSON.stringify({ capturedAt: new Date().toISOString(), pages: results }, null, 2));
for (const page of results) {
  console.log(JSON.stringify({ slug: page.slug, sections: page.sections.length, links: page.links.length, forms: page.forms.length, images: page.images.length, animations: page.animations.length, mutations: page.mutations.length, consoleErrors: page.consoleErrors.length }));
}
