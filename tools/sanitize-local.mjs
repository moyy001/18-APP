#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || "site");
const allowedRoot = path.resolve("D:/xmu/aprapp-clone/site");
if (root !== allowedRoot && !root.startsWith(allowedRoot + path.sep)) {
  throw new Error(`Refusing to edit outside ${allowedRoot}: ${root}`);
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const htmlFiles = walk(root).filter((file) => file.endsWith(".html"));
for (const file of htmlFiles) {
  let source = fs.readFileSync(file, "utf8");
  source = source.replace(/type="[a-f0-9]+-text\/javascript"/gi, 'type="text/javascript"');
  source = source.replace(/\s+data-cf-modified-[a-f0-9]+-=""/gi, "");
  source = source.replace(/if \(!window\.__cfRLUnblockHandlers\) return false;\s*/g, "");
  source = source.replace(/\$crisp\.push\(\['do',\s*'chat:open'\]\)/g, "window.location.href='mailto:AprAppRoot@gmail.com'");
  source = source.replace(/onclick="\$crisp\.push\(\[\\'do\\',\\'chat:open\\'\]\)"/g, 'onclick="window.location.href=\\\'mailto:AprAppRoot@gmail.com\\\'"');
  source = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, (block) => {
    if (/CRISP_WEBSITE_ID|client\.crisp\.chat|cloudflareinsights|data-cf-beacon/i.test(block)) return "";
    return block;
  });
  source = source.replace(/<script\b[^>]*src=["'][^"']*(?:rocket-loader|embed\.tawk\.to)[^"']*["'][^>]*><\/script>/gi, "");
  fs.writeFileSync(file, source);
  console.log(`sanitized ${path.relative(root, file)}`);
}

const jsFiles = walk(root).filter((file) => file.endsWith(".js") && !/cdn-cgi/i.test(file));
for (const file of jsFiles) {
  let source = fs.readFileSync(file, "utf8");
  if (!source.includes("$crisp")) continue;
  source = source.replace(
    /<button class="btn btn-link p-0 align-baseline" style="text-decoration:underline;color:#FFD700;background:none!important;box-shadow:none;" onmouseover="this\.style\.background=\\'none\\'" onclick="\$crisp\.push\(\[\\'do\\',\\'chat:open\\'\]\)">在线客服<\/button>/g,
    '<a href="mailto:AprAppRoot@gmail.com" style="text-decoration:underline;color:#FFD700;">电子邮件</a>'
  );
  fs.writeFileSync(file, source);
  console.log(`sanitized ${path.relative(root, file)}`);
}
