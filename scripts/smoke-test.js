'use strict';
/**
 * End-to-end smoke test. Spawns the server on a random port with a throwaway
 * SQLite file, then exercises every public flow and the admin API.
 *
 *   npm test          (or: node scripts/smoke-test.js)
 */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const PORT = 3400 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;
const ADMIN = 'smoke-test-admin-token';
const dbFile = path.join(os.tmpdir(), `mekong-smoke-${Date.now()}.db`);

const child = spawn(process.execPath, [path.join(ROOT, 'server.js')], {
  cwd: ROOT,
  env: {
    ...process.env,
    PORT: String(PORT),
    HOST: '127.0.0.1',
    DB_FILE: dbFile,
    ADMIN_TOKEN: ADMIN,
    PAYMENT_PROVIDER: 'mock',
    TOPUP_PROVIDER: 'mock',
    MOCK_TOPUP_DELAY_MS: '40',
    ROBLOX_LOOKUP: 'mock',
    TELEGRAM_BOT_TOKEN: '',
    TELEGRAM_CHAT_ID: '',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout.on('data', (d) => { serverLog += d; });
child.stderr.on('data', (d) => { serverLog += d; });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function req(method, p, body, headers = {}) {
  const res = await fetch(BASE + p, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  return { status: res.status, data, headers: res.headers };
}

let passed = 0;
function ok(name, cond, extra) {
  if (!cond) {
    console.error(`  ✗ ${name}`, extra !== undefined ? extra : '');
    throw new Error(`Assertion failed: ${name}`);
  }
  passed++;
  console.log(`  ✓ ${name}`);
}

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/api/health');
      if (r.ok) return;
    } catch { /* not up yet */ }
    await sleep(100);
  }
  throw new Error('Server did not start.\n' + serverLog);
}

async function run() {
  await waitForServer();
  console.log('Mekong Shop smoke test\n');

  // ── Static pages ──
  const home = await req('GET', '/');
  ok('GET / serves the storefront HTML', home.status === 200 && /<title>/.test(home.data));
  const mlbbPage = await req('GET', '/mlbb');
  ok('SPA route /mlbb serves index.html', mlbbPage.status === 200 && /<title>/.test(mlbbPage.data));
  const adminPage = await req('GET', '/admin');
  ok('GET /admin serves the admin HTML', adminPage.status === 200 && /Admin/.test(adminPage.data));
  const nope = await req('GET', '/api/does-not-exist');
  ok('Unknown API path → 404 JSON', nope.status === 404 && nope.data.ok === false);

  // ── Catalogs ──
  const cfg = await req('GET', '/api/config');
  ok('/api/config ok + 6 Robux packages + demo flag', cfg.data.ok && cfg.data.prices.length === 6 && cfg.data.demo === true && cfg.data.payment_methods[0] === 'aba', cfg.data);
  ok('custom range + pay_seconds present', cfg.data.custom_min === 10 && cfg.data.custom_max === 5000 && cfg.data.pay_seconds === 900);

  const gc = await req('GET', '/api/games/config');
  ok('/api/games/config lists mlbb, ros, freefire', gc.data.ok && ['mlbb', 'ros', 'freefire'].every((c) => gc.data.games.some((g) => g.code === c)));
  const mlbb = gc.data.games.find((g) => g.code === 'mlbb');
  ok('MLBB needs zone + has packs with prices', mlbb.needs_zone === true && mlbb.packs.length >= 6 && mlbb.packs[0].price_cents > 0);

  const kc = await req('GET', '/api/keys/config');
  ok('/api/keys/config lists gift cards and keys with stock', kc.data.ok && kc.data.gifts.length >= 2 && kc.data.products.length >= 2 && kc.data.gifts[0].stock > 0);

  const rv = await req('GET', '/api/reviews');
  ok('/api/reviews returns seeded reviews', rv.data.ok && rv.data.items.length >= 3);

  // ── Roblox lookup ──
  const lk = await req('POST', '/api/lookup', { username: 'CoolKid123' });
  ok('/api/lookup finds a mock Roblox profile', lk.data.ok && lk.data.name === 'CoolKid123' && typeof lk.data.display === 'string' && lk.data.id > 0, lk.data);
  const lkBad = await req('POST', '/api/lookup', { username: 'x' });
  ok('/api/lookup rejects a bad username', lkBad.data.ok === false && lkBad.data.error === 'bad_user');

  // ── Robux order → QR → simulate pay → delivered ──
  const o1 = await req('POST', '/api/order', { items: [{ username: 'CoolKid123', robux: 100 }, { username: 'ProGamer99', robux: 50 }], payment_method: 'aba' });
  ok('/api/order creates a two-item Robux order', o1.data.ok && o1.data.token && o1.data.order.amount_cents === 150, o1.data);
  const tok1 = o1.data.token;
  ok('new order is pending_payment with QR url + expiry', o1.data.order.status === 'pending_payment' && o1.data.order.qr_url === `/api/qr/${tok1}.svg` && o1.data.order.seconds_left > 0);

  const qr = await req('GET', `/api/qr/${tok1}.svg`);
  ok('QR endpoint returns an SVG', qr.status === 200 && String(qr.headers.get('content-type')).includes('image/svg+xml') && /<svg/.test(qr.data));
  ok('QR payload is KHQR-shaped (starts with 000201, ends with CRC)', /^000201/.test(o1.data.order.qr_payload) && /6304[0-9A-F]{4}$/.test(o1.data.order.qr_payload), o1.data.order.qr_payload);

  const st1 = await req('GET', `/api/order/status/${tok1}`);
  ok('status poll still pending before payment', st1.data.ok && st1.data.order.status === 'pending_payment');

  const sp1 = await req('POST', `/api/order/simulate-pay/${tok1}`, {});
  ok('simulate-pay moves the order to delivered', sp1.data.ok && sp1.data.order.status === 'delivered' && sp1.data.order.paid_at && sp1.data.order.delivered_at, sp1.data);
  ok('delivered order keeps both items', sp1.data.order.items.length === 2 && sp1.data.order.items[0].username === 'CoolKid123');

  const fb = await req('POST', `/api/feedback/${tok1}`, { text: '⚡ Super fast', show: true });
  ok('feedback accepted on delivered order', fb.data.ok === true);
  const stFb = await req('GET', `/api/order/status/${tok1}`);
  ok('status now includes feedback text', stFb.data.order.feedback && stFb.data.order.feedback.text === '⚡ Super fast');

  // ── Track ──
  const tr = await req('POST', '/api/track', { username: 'coolkid123', robux: 100 });
  ok('/api/track finds the delivered order by username + robux', tr.data.ok && tr.data.orders.length >= 1 && tr.data.orders[0].token === tok1 && tr.data.orders[0].status === 'delivered', tr.data);

  // ── Validation & cancel ──
  const badOrder = await req('POST', '/api/order', { items: [{ username: 'CoolKid123', robux: 7 }] });
  ok('custom amount below minimum is rejected', badOrder.data.ok === false && badOrder.data.error === 'bad_amount');
  const oCancel = await req('POST', '/api/order', { items: [{ username: 'CancelledGuy', robux: 50 }] });
  const c1 = await req('POST', `/api/order/cancel/${oCancel.data.token}`, {});
  ok('cancel works while pending', c1.data.ok && c1.data.cancelled === true && c1.data.order.status === 'cancelled');
  const spCancel = await req('POST', `/api/order/simulate-pay/${oCancel.data.token}`, {});
  ok('cannot simulate-pay a cancelled order', spCancel.data.ok === false && spCancel.data.error === 'not_payable');

  // ── Game top-up (MLBB) ──
  const gBad = await req('POST', '/api/games/lookup', { game: 'mlbb', user_id: '123456789' });
  ok('MLBB lookup without zone → bad_zone', gBad.data.ok === false && gBad.data.error === 'bad_zone');
  const gLk = await req('POST', '/api/games/lookup', { game: 'mlbb', user_id: '123456789', zone: '2001' });
  ok('MLBB lookup returns a nickname', gLk.data.ok && typeof gLk.data.nickname === 'string' && gLk.data.nickname.length > 0, gLk.data);
  const packId = mlbb.packs[0].id;
  const gO = await req('POST', '/api/games/order', { game: 'mlbb', pack_id: packId, user_id: '123456789', zone: '2001', qty: 2 });
  ok('game order created (amount = 2 × pack price)', gO.data.ok && gO.data.order.kind === 'mlbb' && gO.data.order.amount_cents === mlbb.packs[0].price_cents * 2 && gO.data.order.items[0].qty === 2, gO.data);
  const gSp = await req('POST', `/api/order/simulate-pay/${gO.data.token}`, {});
  ok('game order delivered after payment', gSp.data.ok && gSp.data.order.status === 'delivered');
  const gSt = await req('GET', `/api/games/status/${gO.data.token}`);
  ok('games status alias works', gSt.data.ok && gSt.data.order.status === 'delivered');
  const gQr2 = await req('GET', `/api/qr/${gO.data.token}.svg`);
  ok('SVG still renderable for delivered order', gQr2.status === 200);

  // ── Keys / gift cards ──
  const kO = await req('POST', '/api/keys/order', { product_id: 1, qty: 2, username: 'CoolKid123' });
  ok('gift-card order created', kO.data.ok && kO.data.order.amount_cents === 520 * 2 && kO.data.order.items.length === 2, kO.data);
  const kSp = await req('POST', `/api/order/simulate-pay/${kO.data.token}`, {});
  ok('gift-card order delivered with 2 unique codes', kSp.data.ok && kSp.data.order.status === 'delivered' && kSp.data.order.codes.length === 2 && kSp.data.order.codes[0] !== kSp.data.order.codes[1], kSp.data);
  const kc2 = await req('GET', '/api/keys/config');
  const g1After = kc2.data.gifts.find((g) => g.id === 1);
  ok('gift-card stock decremented by 2', g1After.stock === kc.data.gifts.find((g) => g.id === 1).stock - 2, { before: kc.data.gifts[0].stock, after: g1After.stock });

  // ── Chat ──
  const chatCfg = await req('GET', '/api/chat/config');
  ok('/api/chat/config enabled', chatCfg.data.ok && chatCfg.data.enabled === true);
  const th = await req('POST', '/api/chat/thread', { name: 'Smoke Tester' });
  ok('chat thread created', th.data.ok && th.data.token);
  const chatTok = th.data.token;
  const sm = await req('POST', '/api/chat/send', { text: 'Hello, where is my order?', lang: 'en' }, { 'X-Chat': chatTok });
  ok('chat message sent', sm.data.ok && sm.data.id > 0);
  const pl = await req('GET', '/api/chat/poll?after=0', undefined, { 'X-Chat': chatTok });
  ok('chat poll returns customer msg + auto ack', pl.data.ok && pl.data.messages.length === 2 && pl.data.messages[0].sender === 'customer' && pl.data.messages[1].sender === 'bot', pl.data);
  const rt = await req('POST', '/api/chat/rate', { r: 5, note: 'great' }, { 'X-Chat': chatTok });
  ok('chat rating accepted', rt.data.ok === true);

  // ── Admin ──
  const noAuth = await req('GET', '/api/admin/overview');
  ok('admin API without token → 401', noAuth.status === 401 && noAuth.data.error === 'unauthorized');
  const badLogin = await req('POST', '/api/admin/login', { token: 'wrong' });
  ok('admin login with wrong token → 401', badLogin.status === 401);
  const login = await req('POST', '/api/admin/login', { token: ADMIN });
  ok('admin login with correct token → ok', login.data.ok === true);
  const AH = { 'X-Admin-Token': ADMIN };

  const ov = await req('GET', '/api/admin/overview', undefined, AH);
  ok('admin overview reports delivered revenue', ov.data.ok && ov.data.stats.delivered_count >= 3 && ov.data.stats.delivered_cents > 0, ov.data.stats);
  const ao = await req('GET', '/api/admin/orders?limit=20', undefined, AH);
  ok('admin orders list includes recent tokens', ao.data.ok && ao.data.orders.some((o) => o.token === tok1));

  const aChats = await req('GET', '/api/admin/chats', undefined, AH);
  ok('admin chats lists the thread', aChats.data.ok && aChats.data.threads.some((t) => t.token === chatTok));
  const aReply = await req('POST', `/api/admin/chats/${chatTok}/reply`, { text: 'Your order was delivered ✅' }, AH);
  ok('admin reply sent', aReply.data.ok === true);
  const pl2 = await req('GET', '/api/chat/poll?after=2', undefined, { 'X-Chat': chatTok });
  ok('customer poll receives admin reply', pl2.data.ok && pl2.data.messages.some((m) => m.sender === 'admin' && /delivered/.test(m.text)));

  // Manual admin confirm on a pending order
  const oPending = await req('POST', '/api/order', { items: [{ username: 'ManualPay', robux: 50 }] });
  const mp = await req('POST', `/api/admin/orders/${oPending.data.token}/mark-paid`, {}, AH);
  ok('admin mark-paid fulfils an unpaid order', mp.data.ok && mp.data.order.status === 'delivered', mp.data);

  // Sale + settings
  const putSale = await req('PUT', '/api/admin/settings', { sale_pct: 10, sale_minutes: 30 }, AH);
  ok('admin can start a 10% sale', putSale.data.ok && putSale.data.robux.sale.pct === 10);
  const cfgSale = await req('GET', '/api/config');
  const p100 = cfgSale.data.prices.find((p) => p.robux === 100);
  ok('sale applies 10% off (100 R$ → $0.90, was $1.00)', p100.price_cents === 90 && p100.was === 1, p100);
  const oSale = await req('POST', '/api/order', { items: [{ username: 'SaleGuy', robux: 100 }] });
  ok('order total uses sale price (90 cents)', oSale.data.ok && oSale.data.order.amount_cents === 90, oSale.data.order && oSale.data.order.amount_cents);
  const putSaleOff = await req('PUT', '/api/admin/settings', { sale_pct: 0 }, AH);
  ok('admin can end the sale', putSaleOff.data.ok && putSaleOff.data.robux.sale === null);

  // Reviews admin
  const addRev = await req('POST', '/api/admin/reviews', { name: 'Tester', text: 'Works great', rating: 5 }, AH);
  ok('admin can add a review', addRev.data.ok);
  const rv2 = await req('GET', '/api/reviews');
  ok('new review appears publicly', rv2.data.items.some((r) => r.name === 'Tester'));

  // Keys inventory admin
  const ak = await req('GET', '/api/admin/keys', undefined, AH);
  ok('admin keys lists inventory', ak.data.ok && ak.data.products.length >= 4);
  const addK = await req('POST', '/api/admin/keys', { product_id: 1, codes: 'NEW-CODE-0001\nNEW-CODE-0002' }, AH);
  ok('admin can add key codes', addK.data.ok && addK.data.added === 2, addK.data);

  // Unknown key product
  const badKey = await req('POST', '/api/keys/order', { product_id: 999, qty: 1 });
  ok('unknown key product rejected', badKey.data.ok === false && badKey.data.error === 'bad_product');

  console.log(`\nAll ${passed} checks passed ✅\n`);
}

run()
  .catch((e) => {
    console.error('\nSMOKE TEST FAILED:', e.message);
    console.error('--- server log ---\n' + serverLog.slice(-3000));
    process.exitCode = 1;
  })
  .finally(async () => {
    child.kill('SIGTERM');
    await sleep(200);
    for (const f of [dbFile, dbFile + '-wal', dbFile + '-shm']) {
      try { fs.rmSync(f, { force: true }); } catch { /* ignore */ }
    }
    process.exit(process.exitCode || 0);
  });
