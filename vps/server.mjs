// Portable adapter: only site/ is public; reuse the Cloudflare form handler.
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequestPost, onRequest } from '../functions/api/contact.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf',
};
const within = (root, file) => {
  const relative = path.relative(root, file);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
};
function sendJson(res, status, message) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify({ ok: false, message }));
}
function fail(status, message) { return Object.assign(new Error(message), { status }); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0, exceeded = false;
    req.on('data', chunk => {
      if (exceeded) return; // Drain, but never retain additional bytes.
      size += chunk.length;
      if (size > 20_000) { exceeded = true; chunks.length = 0; reject(fail(413, '提交内容过大。')); }
      else chunks.push(chunk);
    });
    req.on('end', () => { if (!exceeded) resolve(Buffer.concat(chunks)); });
    req.on('error', () => reject(fail(400, '提交中断。')));
    req.on('aborted', () => reject(fail(400, '提交中断。')));
  });
}

export function createVpsServer({ env = process.env, siteRoot = path.join(projectRoot, 'site') } = {}) {
  const configuredOrigin = env.PUBLIC_ORIGIN ? new URL(env.PUBLIC_ORIGIN) : null;
  if (configuredOrigin && (!['http:', 'https:'].includes(configuredOrigin.protocol) ||
      configuredOrigin.username || configuredOrigin.password || configuredOrigin.search ||
      configuredOrigin.hash || configuredOrigin.pathname !== '/')) {
    throw new Error('PUBLIC_ORIGIN must be one exact http(s) origin, without a path or credentials.');
  }
  if (env.NODE_ENV === 'production' && (!configuredOrigin || configuredOrigin.protocol !== 'https:')) {
    throw new Error('Production requires PUBLIC_ORIGIN=https://your-domain (no page path).');
  }
  const publicRoot = realpath(siteRoot);
  const server = http.createServer({ maxHeaderSize: 16_384 }, async (req, res) => {
    res.setHeader('x-content-type-options', 'nosniff');
    res.setHeader('referrer-policy', 'strict-origin-when-cross-origin');
    try {
      const rawPath = (req.url || '/').split('?')[0];
      let pathname;
      try { pathname = decodeURIComponent(rawPath); } catch { throw fail(400, '无效路径。'); }
      if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') ||
          pathname.split('/').some(segment => segment.startsWith('.'))) {
        throw fail(404, '页面不存在。');
      }
      if (pathname === '/api/contact') {
        if (req.method !== 'POST') {
          res.setHeader('allow', 'POST');
          const response = onRequest();
          res.writeHead(response.status, Object.fromEntries(response.headers));
          return res.end(await response.text());
        }
        const expectedOrigin = configuredOrigin?.origin || `http://${req.headers.host}`;
        // Browser submissions must be same-origin. No permissive CORS or trust of proxy headers.
        if (req.headers.origin !== expectedOrigin) throw fail(403, '请从本站页面提交表单。');
        const contentType = req.headers['content-type'] || '';
        if (!/^(multipart\/form-data\s*;|application\/x-www-form-urlencoded(?:\s*;|$))/i.test(contentType)) {
          throw fail(415, '仅支持表单提交。');
        }
        if (Number(req.headers['content-length']) > 20_000) throw fail(413, '提交内容过大。');
        const body = await readBody(req);
        const headers = new Headers({ 'content-type': contentType, 'content-length': String(body.length) });
        // Deliberately do not forward CF-Connecting-IP/X-Forwarded-For supplied by clients.
        // Turnstile's remoteip is optional; Nginx handles rate limits independently.
        const request = new Request(new URL('/api/contact', expectedOrigin), { method: 'POST', headers, body });
        let response;
        try { response = await onRequestPost({ request, env }); }
        catch { throw fail(500, '服务暂时不可用。'); }
        res.writeHead(response.status, Object.fromEntries(response.headers));
        return res.end(await response.text());
      }
      if (pathname === '/api' || pathname.startsWith('/api/')) throw fail(404, '接口不存在。');
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('allow', 'GET, HEAD');
        throw fail(405, '仅支持 GET 或 HEAD 请求。');
      }
      // Match the known Pages clean-URL routes, including existing bookmarks.
      const canonical = {
        '/index.html': '/',
        '/premium': '/premium/',
        '/premium/index.html': '/premium/',
        '/2020-statistics.html': '/2020-statistics',
      }[pathname];
      if (canonical) {
        const queryAt = (req.url || '').indexOf('?');
        const query = queryAt < 0 ? '' : req.url.slice(queryAt);
        res.writeHead(308, { location: canonical + query, 'cache-control': 'no-store' });
        return res.end();
      }
      const filePath = pathname === '/2020-statistics' ? '/2020-statistics.html' : pathname;
      const root = await publicRoot;
      let file = path.resolve(root, '.' + filePath);
      if (!within(root, file)) throw fail(404, '页面不存在。');
      let info = await stat(file);
      if (info.isDirectory()) file = path.join(file, 'index.html');
      file = await realpath(file);
      if (!within(root, file)) throw fail(404, '页面不存在。');
      info = await stat(file);
      if (!info.isFile()) throw fail(404, '页面不存在。');
      const headers = {
        'content-type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'accept-ranges': 'bytes',
        'cache-control': 'public, max-age=0, must-revalidate',
        'last-modified': info.mtime.toUTCString(),
      };
      let start = 0, end = info.size - 1, status = 200;
      // Single range support for seekable video. Ignore unknown/multiple ranges (send full file).
      const rangeAllowed = !req.headers['if-range'] || req.headers['if-range'] === info.mtime.toUTCString();
      if (rangeAllowed && req.method === 'GET' && /^bytes=[^,]+$/.test(req.headers.range || '')) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if (!match || (!match[1] && !match[2]) || !info.size) {
          res.setHeader('content-range', `bytes */${info.size}`);
          throw fail(416, '无效的资源范围。');
        }
        if (!match[1]) start = Math.max(0, info.size - Number(match[2]));
        else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= info.size) {
          res.setHeader('content-range', `bytes */${info.size}`);
          throw fail(416, '无效的资源范围。');
        }
        status = 206;
        headers['content-range'] = `bytes ${start}-${end}/${info.size}`;
      }
      headers['content-length'] = String(Math.max(0, end - start + 1));
      res.writeHead(status, headers);
      if (req.method === 'HEAD' || !info.size) return res.end();
      const stream = createReadStream(file, { start, end });
      stream.on('error', () => res.destroy());
      res.on('close', () => stream.destroy());
      stream.pipe(res);
    } catch (error) {
      if (res.headersSent || res.destroyed) return;
      const status = error.status || (['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500);
      sendJson(res, status, error.status ? error.message : status === 404 ? '页面不存在。' : '服务暂时不可用。');
      // Never log bodies, email addresses, keys or provider URLs.
      if (status === 500) console.error('VPS request failed (details omitted).');
    }
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8125);
  const host = process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be 1–65535.');
  if (!['127.0.0.1', '::1'].includes(host)) throw new Error('HOST must be loopback; expose through Nginx, not Node.');
  const server = createVpsServer();
  server.listen(port, host, () => console.log(`VPS adapter listening on http://${host}:${port}`));
  server.on('error', () => { console.error('Unable to start VPS adapter. Check port and configuration.'); process.exitCode = 1; });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
    server.close(() => process.exit(0));
    const deadline = setTimeout(() => { server.closeAllConnections(); process.exit(0); }, 10_000);
    deadline.unref();
  });
}
