'use strict';
/**
 * Mekong Shop — entry point.
 * Zero npm dependencies: node:http + node:sqlite + static files + /api router.
 *
 *   node server.js            start on http://localhost:3000
 *   PORT=8080 node server.js  custom port
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const env = require('./src/env');
const db = require('./src/db');
const orders = require('./src/orders');
const { handleApi } = require('./src/api');

const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: https:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

// HTML routes handled by the SPA (public/index.html). /admin is its own page.
const SPA_ROUTES = new Set(['/', '/robux', '/gift', '/keys', '/mlbb', '/ros', '/freefire', '/check']);
function isSpaRoute(p) {
  return SPA_ROUTES.has(p) || /^\/order\/[A-Za-z0-9_-]{6,64}$/.test(p);
}

function sendFile(res, file, status = 200, head = false) {
  const ext = path.extname(file).toLowerCase();
  const stat = fs.statSync(file);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300',
  });
  if (head) return res.end();
  fs.createReadStream(file).pipe(res);
}

function sendText(res, status, text) {
  res.writeHead(status, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
}

function resolveStatic(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return null; }
  if (rel.includes('\0')) return null;
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) return null;
  return file;
}

const server = http.createServer(async (req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { return sendText(res, 400, 'Bad request'); }
  const method = req.method.toUpperCase();
  const pathname = url.pathname;

  // API
  if (pathname.startsWith('/api/')) {
    const handled = await handleApi(req, res, url);
    if (handled) return;
    return sendText(res, 404, 'Not found');
  }

  if (method !== 'GET' && method !== 'HEAD') return sendText(res, 405, 'Method not allowed');
  const head = method === 'HEAD';

  // Admin page
  if (pathname === '/admin' || pathname === '/admin/') {
    return sendFile(res, path.join(PUBLIC_DIR, 'admin.html'), 200, head);
  }

  // Static files
  if (pathname !== '/') {
    const file = resolveStatic(pathname);
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) return sendFile(res, file, 200, head);
  }

  // SPA routes → index.html
  if (isSpaRoute(pathname)) return sendFile(res, path.join(PUBLIC_DIR, 'index.html'), 200, head);

  // Not found (if it looks like a file, 404; otherwise SPA fallback keeps deep links working)
  if (path.extname(pathname)) return sendText(res, 404, 'Not found');
  return sendFile(res, path.join(PUBLIC_DIR, 'index.html'), 200, head);
});

// ── Boot ────────────────────────────────────────────────────
db.init(env.DB_FILE === ':memory:' ? ':memory:' : env.DB_FILE);

const sweeper = setInterval(() => {
  orders.expireStale().catch((e) => console.error('[sweeper]', e));
}, 30000);
sweeper.unref();

server.listen(env.PORT, env.HOST, () => {
  const base = env.PUBLIC_URL || `http://localhost:${env.PORT}`;
  console.log(`\n  ${env.SHOP_NAME} is running`);
  console.log(`  Storefront : ${base}/`);
  console.log(`  Admin      : ${base}/admin`);
  console.log(`  Payments   : ${env.PAYMENT_PROVIDER}${env.PAYMENT_PROVIDER === 'mock' ? ' (demo QR, no real money)' : ''}`);
  console.log(`  Top-up     : ${env.TOPUP_PROVIDER}${env.TOPUP_PROVIDER === 'mock' ? ' (instant simulated delivery)' : ''}`);
  console.log(`  Database   : ${env.DB_FILE}\n`);
  if (env.ADMIN_TOKEN === 'change-me-admin-token') {
    console.warn('  ⚠  ADMIN_TOKEN is the default value — change it in .env before exposing this server.\n');
  }
  orders.resumeProcessing();
});

function shutdown() {
  clearInterval(sweeper);
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = server;
