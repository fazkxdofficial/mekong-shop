'use strict';
/**
 * HTTP API router. Every answer is `{ok:true,...}` or `{ok:false,error:"code"}`
 * (same convention as the original site's XHR layer).
 *
 * Public endpoints
 *   GET  /api/health
 *   GET  /api/config
 *   GET  /api/reviews
 *   POST /api/lookup                       {username}
 *   POST /api/order                        {items:[{username,robux}], payment_method}
 *   GET  /api/order/status/:token
 *   POST /api/order/cancel/:token
 *   POST /api/order/simulate-pay/:token    (demo only: PAYMENT_PROVIDER=mock)
 *   GET  /api/qr/:token.svg
 *   POST /api/track                        {username, robux}
 *   POST /api/feedback/:token              {text, show}
 *   GET  /api/games/config
 *   POST /api/games/lookup                 {game, user_id, zone}
 *   POST /api/games/order                  {game, pack_id, user_id, zone, qty, payment_method}
 *   GET  /api/games/status/:token | POST /api/games/cancel/:token | GET /api/games/qr/:token.svg
 *   GET  /api/keys/config
 *   POST /api/keys/order                   {product_id, qty, payment_method, username?}
 *   GET  /api/keys/status/:token | POST /api/keys/cancel/:token | GET /api/keys/qr/:token.svg
 *   GET  /api/chat/config | POST /api/chat/thread | POST /api/chat/send
 *   GET  /api/chat/poll?after= | POST /api/chat/rate
 *   POST /api/payway/callback              (optional PayWay return URL)
 *
 * Admin endpoints (header X-Admin-Token): see README "Admin API".
 */
const db = require('./db');
const env = require('./env');
const catalog = require('./catalog');
const orders = require('./orders');
const chat = require('./chat');
const { qrSvg } = require('./qr');
const { provider: paymentProvider } = require('./payments');
const { rateLimit, readJson, clientIp, usd, nowIso } = require('./util');

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendSvg(res, svg) {
  res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(svg);
}

function fail(status, code) {
  return { __status: status, ok: false, error: code };
}

function requireAdmin(req) {
  const token = req.headers['x-admin-token'];
  if (!token || String(token) !== String(env.ADMIN_TOKEN)) return false;
  return true;
}

// ── Handlers ────────────────────────────────────────────────
async function hConfig() {
  return { ok: true, ...catalog.publicRobuxConfig() };
}

async function hReviews() {
  const rows = db.all('SELECT name, text, rating, created_at FROM reviews WHERE shown = 1 ORDER BY id DESC LIMIT 30');
  return { ok: true, items: rows.map((r) => ({ name: r.name, text: r.text, rating: r.rating, at: r.created_at })) };
}

async function hLookup(ctx) {
  if (!rateLimit('lookup:' + ctx.ip, 60, 60000)) return fail(429, 'rate_limited');
  const res = await catalog.lookupRoblox(String(ctx.body.username || '').trim().replace(/^@/, ''));
  return res.ok ? { ok: true, ...res } : fail(200, res.error || 'bad_user');
}

async function hCreateRobuxOrder(ctx) {
  if (!rateLimit('order:' + ctx.ip, 20, 60000)) return fail(429, 'rate_limited');
  const row = await orders.createRobuxOrder({ items: ctx.body.items, payment_method: ctx.body.payment_method });
  return { ok: true, token: row.token, order: orders.serializeOrder(row) };
}

async function hOrderStatus(ctx) {
  const row = await orders.refreshOrder(ctx.params.token);
  if (!row) return fail(404, 'not_found');
  return { ok: true, order: orders.serializeOrder(row) };
}

async function hOrderCancel(ctx) {
  const res = await orders.cancelOrder(ctx.params.token);
  if (!res.cancelled) return { ok: false, error: 'not_cancellable', cancelled: false, paid: !!res.paid, order: orders.serializeOrder(res.row) };
  return { ok: true, cancelled: true, order: orders.serializeOrder(res.row) };
}

async function hSimulatePay(ctx) {
  if (!rateLimit('sim:' + ctx.ip, 30, 60000)) return fail(429, 'rate_limited');
  try {
    const row = await orders.simulatePay(ctx.params.token);
    return { ok: true, order: orders.serializeOrder(row) };
  } catch (e) {
    if (e.code === 'order_expired') return { ok: false, error: 'order_expired', order: orders.serializeOrder(orders.getRowByToken(ctx.params.token)) };
    throw e;
  }
}

async function hQr(ctx) {
  const row = orders.getRowByToken(ctx.params.token);
  if (!row || !row.qr_payload) {
    ctx.res.writeHead(404, { 'Content-Type': 'text/plain' });
    ctx.res.end('No QR');
    return null; // already answered
  }
  sendSvg(ctx.res, qrSvg(row.qr_payload));
  return null;
}

async function hTrack(ctx) {
  if (!rateLimit('track:' + ctx.ip, 30, 60000)) return fail(429, 'rate_limited');
  const list = orders.trackRobux(String(ctx.body.username || '').trim().replace(/^@/, ''), ctx.body.robux);
  return { ok: true, orders: list };
}

async function hFeedback(ctx) {
  await orders.addFeedback(ctx.params.token, ctx.body.text, ctx.body.show);
  return { ok: true };
}

async function hGamesConfig() {
  return { ok: true, games: catalog.gamesConfig() };
}

async function hGamesLookup(ctx) {
  if (!rateLimit('glookup:' + ctx.ip, 60, 60000)) return fail(429, 'rate_limited');
  const res = await catalog.lookupGame(String(ctx.body.game || ''), ctx.body.user_id, ctx.body.zone);
  return res.ok ? res : fail(200, res.error || 'not_found');
}

async function hGameOrder(ctx) {
  if (!rateLimit('gorder:' + ctx.ip, 20, 60000)) return fail(429, 'rate_limited');
  const row = await orders.createGameOrder({
    game: String(ctx.body.game || ''), pack_id: ctx.body.pack_id, user_id: ctx.body.user_id,
    zone: ctx.body.zone, qty: ctx.body.qty, payment_method: ctx.body.payment_method,
  });
  return { ok: true, token: row.token, order: orders.serializeOrder(row) };
}

async function hKeysConfig() {
  return { ok: true, ...catalog.keysConfig() };
}

async function hKeyOrder(ctx) {
  if (!rateLimit('korder:' + ctx.ip, 20, 60000)) return fail(429, 'rate_limited');
  const row = await orders.createKeyOrder({
    product_id: ctx.body.product_id, qty: ctx.body.qty, username: ctx.body.username, payment_method: ctx.body.payment_method,
  });
  return { ok: true, token: row.token, order: orders.serializeOrder(row) };
}

// ── PayWay callback (optional) ──────────────────────────────
async function hPaywayCallback(ctx) {
  // PayWay may POST JSON or form data; the status poll is the source of truth.
  // If tran_id + approved status are present, mark paid immediately.
  try {
    const b = ctx.body || {};
    const tid = b.tran_id || b.tranId;
    const status = String(b.status || b.payment_status || '').toUpperCase();
    if (tid && (status === 'APPROVED' || status === '0' || status === '00' || status === 'SUCCESS')) {
      const row = orders.getRowByToken(tid);
      if (row && row.status === 'pending_payment' && row.payment_provider === 'payway') {
        const fresh = await orders.markPaid(tid, b.apv || 'payway-callback');
        if (fresh) orders.fulfilOrder(fresh.id).catch(() => {});
      }
    }
  } catch { /* ignore */ }
  ctx.res.writeHead(200, { 'Content-Type': 'text/plain' });
  ctx.res.end('OK');
  return null;
}

// ── Admin handlers ──────────────────────────────────────────
async function hAdminOverview() {
  return { ok: true, stats: orders.stats(), provider: { payment: env.PAYMENT_PROVIDER, topup: env.TOPUP_PROVIDER }, env: { shop: env.SHOP_NAME, demo: env.PAYMENT_PROVIDER === 'mock' } };
}

async function hAdminOrders(ctx) {
  return { ok: true, orders: orders.listOrders(ctx.url.searchParams.get('limit') || 100) };
}

async function hAdminMarkPaid(ctx) {
  let row = orders.getRowByToken(ctx.params.token);
  if (!row) return fail(404, 'not_found');
  if (row.status === 'pending_payment') {
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await orders.expireStale();
      return fail(409, 'order_expired');
    }
    row = await orders.markPaid(row.token, 'ADMIN-MANUAL');
  }
  if (row.status === 'processing' || row.status === 'delivered') row = await orders.fulfilOrder(row.id);
  return { ok: true, order: orders.serializeOrder(orders.getRowById(row.id)) };
}

async function hAdminResolve(ctx) {
  const row = orders.getRowByToken(ctx.params.token);
  if (!row) return fail(404, 'not_found');
  const result = String(ctx.body.result || '');
  if (!['delivered', 'failed'].includes(result)) return fail(400, 'bad_result');
  if (row.status !== 'processing') return fail(409, 'not_processing');
  const fresh = orders.applyFulfilResult(row.id, { status: result, error: String(ctx.body.note || 'resolved by admin'), ref: 'ADMIN-RESOLVED' });
  return { ok: true, order: orders.serializeOrder(fresh) };
}

async function hAdminChats() {
  return { ok: true, threads: chat.adminThreads() };
}
async function hAdminChatMessages(ctx) {
  return chat.adminMessages(ctx.params.token);
}
async function hAdminChatReply(ctx) {
  return chat.adminReply(ctx.params.token, ctx.body);
}

async function hAdminReviews() {
  const rows = db.all('SELECT * FROM reviews ORDER BY id DESC LIMIT 100');
  return { ok: true, items: rows.map((r) => ({ id: r.id, name: r.name, text: r.text, rating: r.rating, shown: !!r.shown, at: r.created_at })) };
}
async function hAdminAddReview(ctx) {
  const name = String(ctx.body.name || 'Customer').trim().slice(0, 40) || 'Customer';
  const text = String(ctx.body.text || '').trim().slice(0, 500);
  if (text.length < 2) return fail(400, 'bad_text');
  const rating = Math.min(5, Math.max(1, parseInt(ctx.body.rating, 10) || 5));
  db.run('INSERT INTO reviews (name, text, rating, shown, created_at) VALUES (?, ?, ?, ?, ?)', name, text, rating, ctx.body.shown === false ? 0 : 1, nowIso());
  return { ok: true };
}
async function hAdminDeleteReview(ctx) {
  db.run('DELETE FROM reviews WHERE id = ?', Number(ctx.params.id));
  return { ok: true };
}
async function hAdminFeedback() {
  const rows = db.all('SELECT id, order_token, text, created_at FROM feedback ORDER BY id DESC LIMIT 100');
  return { ok: true, items: rows.map((r) => ({ id: r.id, token: r.order_token, text: r.text, at: r.created_at })) };
}

async function hAdminGetSettings() {
  return { ok: true, robux: catalog.robuxSettings(), keys: catalog.keysConfig(), games: catalog.gamesConfig() };
}

async function hAdminPutSettings(ctx) {
  const cur = catalog.robuxSettings();
  const b = ctx.body || {};
  const next = { ...cur };
  const int = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : null);
  if ('stock' in b) {
    if (b.stock === null || b.stock === '') next.stock = null;
    else { const v = int(b.stock); if (v == null || v < 0) return fail(400, 'bad_stock'); next.stock = v; }
  }
  if ('in_stock' in b) next.in_stock = !!b.in_stock;
  if ('preorder' in b) next.preorder = !!b.preorder;
  if ('pay_seconds' in b) { const v = int(b.pay_seconds); if (v == null || v < 120 || v > 3600) return fail(400, 'bad_pay_seconds'); next.pay_seconds = v; }
  if ('per100' in b) { const v = int(b.per100); if (v == null || v < 1 || v > 100000) return fail(400, 'bad_per100'); next.per100 = v; }
  if ('custom_min' in b) { const v = int(b.custom_min); if (v == null || v < 1) return fail(400, 'bad_custom_min'); next.custom_min = v; }
  if ('custom_max' in b) { const v = int(b.custom_max); if (v == null || v < next.custom_min) return fail(400, 'bad_custom_max'); next.custom_max = v; }
  if (Array.isArray(b.prices)) {
    const prices = [];
    for (const p of b.prices.slice(0, 24)) {
      const robux = int(p && p.robux);
      const price = int(p && p.price_cents);
      if (!(robux > 0 && price > 0)) return fail(400, 'bad_price_row');
      prices.push({ robux, price, available: p.available !== false });
    }
    if (prices.length) next.prices = prices;
  }
  if ('sale_pct' in b) {
    const pct = int(b.sale_pct) || 0;
    if (pct === 0) next.sale = null;
    else {
      const mins = int(b.sale_minutes) || 60;
      if (pct < 1 || pct > 50 || mins < 1 || mins > 60 * 24 * 14) return fail(400, 'bad_sale');
      next.sale = { pct, ends_at: new Date(Date.now() + mins * 60000).toISOString() };
    }
  }
  db.setSetting('robux', next);
  return { ok: true, robux: catalog.robuxSettings() };
}

async function hAdminKeys() {
  const prods = db.all('SELECT * FROM keys_products ORDER BY kind, sort, id');
  return {
    ok: true,
    products: prods.map((p) => ({
      id: p.id, kind: p.kind, name: p.name, price_cents: p.price_cents,
      codes: db.all('SELECT id, code, used_by_order, used_at FROM keys_inventory WHERE product_id = ? ORDER BY id', p.id),
    })),
  };
}
async function hAdminAddKeys(ctx) {
  const pid = Number(ctx.body.product_id);
  const p = db.get('SELECT * FROM keys_products WHERE id = ?', pid);
  if (!p) return fail(404, 'bad_product');
  const codes = String(ctx.body.codes || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 200);
  let added = 0;
  for (const code of codes) {
    const r = db.run('INSERT OR IGNORE INTO keys_inventory (product_id, code) VALUES (?, ?)', pid, code.slice(0, 200));
    if (r.changes) added++;
  }
  return { ok: true, added };
}

// ── Route table ─────────────────────────────────────────────
const ROUTES = [
  ['GET', /^\/api\/health$/, async () => ({ ok: true, now: nowIso(), payment_provider: env.PAYMENT_PROVIDER, topup_provider: env.TOPUP_PROVIDER })],
  ['GET', /^\/api\/config$/, hConfig],
  ['GET', /^\/api\/reviews$/, hReviews],
  ['POST', /^\/api\/lookup$/, hLookup],
  ['POST', /^\/api\/order$/, hCreateRobuxOrder],
  ['GET', /^\/api\/order\/status\/([A-Za-z0-9_-]{6,64})$/, hOrderStatus, ['token']],
  ['POST', /^\/api\/order\/cancel\/([A-Za-z0-9_-]{6,64})$/, hOrderCancel, ['token']],
  ['POST', /^\/api\/order\/simulate-pay\/([A-Za-z0-9_-]{6,64})$/, hSimulatePay, ['token']],
  ['GET', /^\/api\/qr\/([A-Za-z0-9_-]{6,64})\.svg$/, hQr, ['token']],
  ['GET', /^\/api\/order\/qr\/([A-Za-z0-9_-]{6,64})\.svg$/, hQr, ['token']],
  ['POST', /^\/api\/track$/, hTrack],
  ['POST', /^\/api\/feedback\/([A-Za-z0-9_-]{6,64})$/, hFeedback, ['token']],

  ['GET', /^\/api\/games\/config$/, hGamesConfig],
  ['POST', /^\/api\/games\/lookup$/, hGamesLookup],
  ['POST', /^\/api\/games\/order$/, hGameOrder],
  ['GET', /^\/api\/games\/status\/([A-Za-z0-9_-]{6,64})$/, hOrderStatus, ['token']],
  ['POST', /^\/api\/games\/cancel\/([A-Za-z0-9_-]{6,64})$/, hOrderCancel, ['token']],
  ['GET', /^\/api\/games\/qr\/([A-Za-z0-9_-]{6,64})\.svg$/, hQr, ['token']],

  ['GET', /^\/api\/keys\/config$/, hKeysConfig],
  ['POST', /^\/api\/keys\/order$/, hKeyOrder],
  ['GET', /^\/api\/keys\/status\/([A-Za-z0-9_-]{6,64})$/, hOrderStatus, ['token']],
  ['POST', /^\/api\/keys\/cancel\/([A-Za-z0-9_-]{6,64})$/, hOrderCancel, ['token']],
  ['GET', /^\/api\/keys\/qr\/([A-Za-z0-9_-]{6,64})\.svg$/, hQr, ['token']],

  ['GET', /^\/api\/chat\/config$/, async () => chat.config()],
  ['POST', /^\/api\/chat\/thread$/, async (ctx) => chat.createThread(ctx.body.name)],
  ['POST', /^\/api\/chat\/send$/, async (ctx) => chat.send(ctx.req.headers['x-chat'], ctx.body)],
  ['GET', /^\/api\/chat\/poll$/, async (ctx) => chat.poll(ctx.req.headers['x-chat'], ctx.url.searchParams.get('after'))],
  ['POST', /^\/api\/chat\/rate$/, async (ctx) => chat.rate(ctx.req.headers['x-chat'], ctx.body)],

  ['POST', /^\/api\/payway\/callback$/, hPaywayCallback],
  ['GET', /^\/api\/payway\/callback$/, async (ctx) => { ctx.res.writeHead(200, { 'Content-Type': 'text/plain' }); ctx.res.end('OK'); return null; }],
];

const ADMIN_ROUTES = [
  ['GET', /^\/api\/admin\/overview$/, hAdminOverview],
  ['GET', /^\/api\/admin\/orders$/, hAdminOrders],
  ['POST', /^\/api\/admin\/orders\/([A-Za-z0-9_-]{6,64})\/mark-paid$/, hAdminMarkPaid, ['token']],
  ['POST', /^\/api\/admin\/orders\/([A-Za-z0-9_-]{6,64})\/resolve$/, hAdminResolve, ['token']],
  ['GET', /^\/api\/admin\/chats$/, hAdminChats],
  ['GET', /^\/api\/admin\/chats\/([A-Za-z0-9_-]{6,64})\/messages$/, hAdminChatMessages, ['token']],
  ['POST', /^\/api\/admin\/chats\/([A-Za-z0-9_-]{6,64})\/reply$/, hAdminChatReply, ['token']],
  ['GET', /^\/api\/admin\/reviews$/, hAdminReviews],
  ['POST', /^\/api\/admin\/reviews$/, hAdminAddReview],
  ['DELETE', /^\/api\/admin\/reviews\/(\d+)$/, hAdminDeleteReview, ['id']],
  ['GET', /^\/api\/admin\/feedback$/, hAdminFeedback],
  ['GET', /^\/api\/admin\/settings$/, hAdminGetSettings],
  ['PUT', /^\/api\/admin\/settings$/, hAdminPutSettings],
  ['GET', /^\/api\/admin\/keys$/, hAdminKeys],
  ['POST', /^\/api\/admin\/keys$/, hAdminAddKeys],
];

/**
 * Handle an /api/* request. Returns true when the request was handled.
 */
async function handleApi(req, res, url) {
  const pathname = url.pathname;
  if (!pathname.startsWith('/api/')) return false;
  const method = req.method.toUpperCase();
  const ip = clientIp(req);

  try {
    // Admin login (no auth header yet)
    if (pathname === '/api/admin/login' && method === 'POST') {
      if (!rateLimit('login:' + ip, 10, 5 * 60000)) return sendJson(res, 429, { ok: false, error: 'rate_limited' }), true;
      const body = await readJson(req);
      if (body && typeof body.token === 'string' && body.token === env.ADMIN_TOKEN) return sendJson(res, 200, { ok: true }), true;
      return sendJson(res, 401, { ok: false, error: 'bad_token' }), true;
    }

    const isAdmin = pathname.startsWith('/api/admin/');
    if (isAdmin && !requireAdmin(req)) {
      sendJson(res, 401, { ok: false, error: 'unauthorized' });
      return true;
    }

    const table = isAdmin ? ADMIN_ROUTES : ROUTES;
    let matched = false;
    for (const [m, re, handler, names] of table) {
      const mm = re.exec(pathname);
      if (!mm) continue;
      matched = true;
      if (m !== method) continue;
      const params = {};
      (names || []).forEach((n, i) => { params[n] = decodeURIComponent(mm[i + 1]); });
      const needBody = ['POST', 'PUT', 'PATCH'].includes(method);
      let body = {};
      if (needBody) {
        const ct = String(req.headers['content-type'] || '');
        if (ct.includes('application/x-www-form-urlencoded')) {
          const raw = await new Promise((resolve) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 65536) req.destroy(); }); req.on('end', () => resolve(s)); req.on('error', () => resolve('')); });
          body = Object.fromEntries(new URLSearchParams(raw));
        } else {
          body = await readJson(req);
          if (body === null) { sendJson(res, 400, { ok: false, error: 'bad_json' }); return true; }
        }
      }
      const ctx = { req, res, url, params, body, ip };
      const out = await handler(ctx);
      if (out === null || out === undefined) return true; // handler already answered
      const status = out.__status || 200;
      if (out.__status) delete out.__status;
      sendJson(res, status, out);
      return true;
    }
    if (matched) { sendJson(res, 405, { ok: false, error: 'method_not_allowed' }); return true; }
    sendJson(res, 404, { ok: false, error: 'not_found' });
    return true;
  } catch (e) {
    const status = e && e.status ? e.status : 500;
    const code = (e && e.code) || 'server_error';
    if (status >= 500) console.error('[api]', pathname, e);
    if (!res.headersSent) sendJson(res, status, { ok: false, error: code });
    return true;
  }
}

module.exports = { handleApi, sendJson };
