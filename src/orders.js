'use strict';
/**
 * Order lifecycle:
 *   pending_payment → processing → delivered | failed
 *   pending_payment → cancelled | expired
 *
 * Payment is delegated to src/payments (mock | payway).
 * Delivery is delegated to src/topup (mock | farameng | topix); key/gift-card
 * orders are fulfilled locally from keys_inventory.
 */
const db = require('./db');
const env = require('./env');
const catalog = require('./catalog');
const { provider: paymentProvider } = require('./payments');
const { provider: topupProvider } = require('./topup');
const {
  makeToken, nowIso, validUsername, validPlayerId, validZone, notifyTelegram,
} = require('./util');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHECK_THROTTLE = new Map();

function httpError(status, code, extra) {
  return Object.assign(new Error(code), { status, code, ...(extra || {}) });
}

function uniqueToken() {
  for (let i = 0; i < 5; i++) {
    const t = makeToken(12);
    if (!db.get('SELECT 1 AS x FROM orders WHERE token = ?', t)) return t;
  }
  return makeToken(16);
}

function getRowByToken(token) {
  return db.get('SELECT * FROM orders WHERE token = ?', String(token || ''));
}
function getRowById(id) {
  return db.get('SELECT * FROM orders WHERE id = ?', Number(id));
}
function getItems(orderId) {
  return db.all(
    `SELECT i.*, COALESCE(p.provider_ref, '') AS provider_ref, p.stock AS pack_stock
       FROM order_items i
       LEFT JOIN game_packs p ON p.id = i.product_id
      WHERE i.order_id = ? ORDER BY i.id`,
    Number(orderId)
  );
}
function parseMeta(row) {
  try { return JSON.parse(row.meta || '{}'); } catch { return {}; }
}

function serializeOrder(row) {
  const items = getItems(row.id);
  const meta = parseMeta(row);
  const paySecs = catalog.robuxSettings().pay_seconds || 900;
  const expires = new Date(row.expires_at).getTime();
  let reorder = null;
  if (row.kind === 'robux') {
    reorder = { kind: 'robux', items: items.map((i) => ({ username: i.username, robux: i.robux })) };
  } else if (row.kind === 'key') {
    reorder = { kind: 'key', product_id: meta.key_product_id, qty: items.length, username: meta.username || null };
  } else if (items[0] && items[0].product_id) {
    reorder = {
      kind: 'game', game: row.kind, pack_id: items[0].product_id,
      user_id: items[0].username, zone: items[0].zone || '', qty: items[0].qty || 1,
    };
  }
  return {
    token: row.token,
    kind: row.kind,
    key_kind: meta.key_kind || null,
    reorder,
    st: row.status,
    status: row.status,
    amount_cents: row.amount_cents,
    price: row.amount_cents / 100,
    payment_method: row.payment_method,
    payment_provider: row.payment_provider,
    qr_url: row.qr_image || (row.qr_payload ? `/api/qr/${row.token}.svg` : null),
    qr_payload: row.qr_payload || null,
    deep: row.deep_link || null,
    demo: row.payment_provider === 'mock',
    pay_seconds: paySecs,
    expires_at: row.expires_at,
    seconds_left: row.status === 'pending_payment' ? Math.max(0, Math.floor((expires - Date.now()) / 1000)) : 0,
    items: items.map((i) => ({
      name: i.name,
      game_code: i.game_code || null,
      username: i.username || null,
      zone: i.zone || null,
      qty: i.qty,
      robux: i.robux == null ? null : i.robux,
      price: (i.unit_price_cents * i.qty) / 100,
      price_cents: i.unit_price_cents * i.qty,
      code: i.delivered_code || null,
    })),
    codes: items.filter((i) => i.delivered_code).map((i) => i.delivered_code),
    error: row.error || null,
    feedback: meta.feedback ? { text: meta.feedback.text, at: meta.feedback.at } : null,
    created_at: row.created_at,
    paid_at: row.paid_at || null,
    delivered_at: row.delivered_at || null,
    provider_ref: row.provider_ref || null,
  };
}

async function createOrder({ kind, items, amount_cents, meta }) {
  const paySecs = Math.max(60, Number(catalog.robuxSettings().pay_seconds) || 900);
  const now = Date.now();
  const token = uniqueToken();
  const created_at = new Date(now).toISOString();
  const expires_at = new Date(now + paySecs * 1000).toISOString();
  let orderId;
  db.transaction(() => {
    const r = db.run(
      `INSERT INTO orders (token, kind, status, payment_method, payment_provider, topup_provider, amount_cents, meta, expires_at, created_at, updated_at)
       VALUES (?, ?, 'pending_payment', 'aba', ?, ?, ?, ?, ?, ?, ?)`,
      token, kind, paymentProvider.name, topupProvider.name, amount_cents, JSON.stringify(meta || {}), expires_at, created_at, created_at
    );
    orderId = Number(r.lastInsertRowid);
    for (const it of items) {
      db.run(
        `INSERT INTO order_items (order_id, game_code, product_id, name, username, zone, qty, unit_price_cents, robux)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        orderId, it.game_code || null, it.product_id || null, it.name, it.username || null, it.zone || null,
        it.qty || 1, it.unit_price_cents || 0, it.robux == null ? null : it.robux
      );
    }
  });
  const row = getRowById(orderId);
  try {
    const pay = await paymentProvider.createPayment(row);
    db.run('UPDATE orders SET qr_payload = ?, qr_image = ?, deep_link = ?, updated_at = ? WHERE id = ?',
      pay.qr_payload || null, pay.qr_image || null, pay.deep || null, nowIso(), orderId);
  } catch (e) {
    db.run("UPDATE orders SET status = 'failed', error = 'payment_unavailable', updated_at = ? WHERE id = ?", nowIso(), orderId);
    throw httpError(502, 'payment_unavailable');
  }
  notifyTelegram(env, `🛒 New order <b>${token}</b> · ${kind} · $${(amount_cents / 100).toFixed(2)}`);
  return getRowById(orderId);
}

// ── Public order creation ───────────────────────────────────
async function createRobuxOrder({ items, payment_method }) {
  const r = catalog.robuxSettings();
  if (!r.in_stock && !r.preorder) throw httpError(409, 'out_of_stock');
  if (!Array.isArray(items) || items.length < 1 || items.length > 5) throw httpError(400, 'bad_items');
  const seen = new Set();
  const rows = [];
  let total = 0;
  for (const raw of items) {
    const username = String((raw && raw.username) || '').trim();
    const robux = Number(raw && raw.robux);
    if (!validUsername(username)) throw httpError(400, 'bad_user');
    if (seen.has(username.toLowerCase())) throw httpError(400, 'dup');
    seen.add(username.toLowerCase());
    const q = catalog.quoteRobux(robux);
    if (!q.ok) throw httpError(400, q.error);
    total += q.cents;
    rows.push({ game_code: null, product_id: null, name: `${robux} R$`, username, zone: null, qty: 1, unit_price_cents: q.cents, robux });
  }
  return createOrder({ kind: 'robux', items: rows, amount_cents: total, meta: { payment_method: payment_method || 'aba' } });
}

async function createGameOrder({ game, pack_id, user_id, zone, qty, payment_method }) {
  const g = catalog.gameByCode(game);
  if (!g) throw httpError(400, 'bad_game');
  const pack = catalog.packById(pack_id);
  if (!pack || pack.game_code !== g.code) throw httpError(400, 'bad_pack');
  if (pack.stock != null && pack.stock < 1) throw httpError(409, 'out_of_stock');
  const uid = String(user_id || '').trim();
  const z = String(zone == null ? '' : zone).trim();
  if (!validPlayerId(uid)) throw httpError(400, 'bad_id');
  if (g.needs_zone && !z) throw httpError(400, 'bad_zone');
  if (z && !validZone(z)) throw httpError(400, 'bad_zone');
  let n = parseInt(qty, 10);
  if (!Number.isInteger(n) || n < 1) n = 1;
  n = Math.min(n, 10);
  if (pack.stock != null) n = Math.min(n, pack.stock);
  if (n < 1) throw httpError(409, 'out_of_stock');

  const check = await topupProvider.lookupPlayer({ game: g.code, gameDef: g, userId: uid, zone: z || null });
  if (!check || !check.ok) throw httpError(400, (check && check.error) || 'not_found');

  const total = pack.price_cents * n;
  const row = await createOrder({
    kind: g.code,
    items: [{ game_code: g.code, product_id: pack.id, name: pack.name, username: uid, zone: g.needs_zone ? z : null, qty: n, unit_price_cents: pack.price_cents }],
    amount_cents: total,
    meta: { payment_method: payment_method || 'aba', nickname: check.nickname || null },
  });
  return row;
}

async function createKeyOrder({ product_id, qty, username, payment_method }) {
  const kp = catalog.keyProduct(product_id);
  if (!kp) throw httpError(400, 'bad_product');
  let n = parseInt(qty, 10);
  if (!Number.isInteger(n) || n < 1) n = 1;
  n = Math.min(n, 10, kp.stock);
  if (n < 1) throw httpError(409, 'out_of_stock');
  let uname = null;
  if (kp.kind === 'gift' && username) {
    uname = String(username).trim();
    if (!validUsername(uname)) throw httpError(400, 'bad_user');
  }
  const items = Array.from({ length: n }, () => ({
    game_code: kp.kind, product_id: null, name: kp.name, username: uname, zone: null, qty: 1, unit_price_cents: kp.price_cents,
  }));
  return createOrder({
    kind: 'key', items, amount_cents: kp.price_cents * n,
    meta: { payment_method: payment_method || 'aba', key_product_id: kp.id, key_kind: kp.kind, username: uname },
  });
}

// ── Payment / fulfilment state machine ──────────────────────
async function markPaid(token, ref) {
  const row = getRowByToken(token);
  if (!row || row.status !== 'pending_payment') return row;
  const now = nowIso();
  db.run("UPDATE orders SET status = 'processing', paid_at = ?, provider_ref = COALESCE(?, provider_ref), updated_at = ? WHERE id = ? AND status = 'pending_payment'",
    now, ref || null, now, row.id);
  const fresh = getRowById(row.id);
  notifyTelegram(env, `💰 Paid <b>${token}</b> · $${(fresh.amount_cents / 100).toFixed(2)} · fulfilling…`);
  return fresh;
}

function applyFulfilResult(orderId, res) {
  const row = getRowById(orderId);
  if (!row || row.status !== 'processing') return getRowById(orderId);
  const now = nowIso();
  const status = res && res.status;
  if (status === 'delivered') {
    db.transaction(() => {
      db.run("UPDATE orders SET status = 'delivered', delivered_at = ?, provider_ref = COALESCE(?, provider_ref), error = NULL, updated_at = ? WHERE id = ?",
        now, res.ref || null, now, row.id);
      const items = getItems(row.id);
      if (row.kind === 'robux') {
        const r = catalog.robuxSettings();
        if (r.stock != null) {
          const total = items.reduce((a, i) => a + (Number(i.robux) || 0) * (i.qty || 1), 0);
          db.setSetting('robux', { ...r, stock: Math.max(0, Math.round(r.stock) - total) });
        }
      } else {
        for (const it of items) {
          if (it.product_id) db.run('UPDATE game_packs SET stock = CASE WHEN stock IS NULL THEN NULL ELSE MAX(0, stock - ?) END WHERE id = ?', it.qty || 1, it.product_id);
        }
      }
    });
    notifyTelegram(env, `✅ Delivered <b>${row.token}</b> · ${row.kind} · $${(row.amount_cents / 100).toFixed(2)}`);
  } else if (status === 'failed') {
    const msg = String((res && res.error) || 'delivery_failed').slice(0, 300);
    db.run("UPDATE orders SET status = 'failed', error = ?, provider_ref = COALESCE(?, provider_ref), updated_at = ? WHERE id = ?",
      msg, (res && res.ref) || null, now, row.id);
    notifyTelegram(env, `❌ Failed <b>${row.token}</b> · ${msg}`);
  } else if (res && res.ref) {
    db.run('UPDATE orders SET provider_ref = ?, updated_at = ? WHERE id = ?', res.ref, now, row.id);
  }
  return getRowById(orderId);
}

function deliverKeyOrder(row, meta) {
  try {
    db.transaction(() => {
      const now = nowIso();
      const pending = db.all('SELECT * FROM order_items WHERE order_id = ? AND delivered_code IS NULL ORDER BY id', row.id);
      for (const it of pending) {
        const inv = db.get('SELECT * FROM keys_inventory WHERE product_id = ? AND used_by_order IS NULL ORDER BY id LIMIT 1', meta.key_product_id);
        if (!inv) throw httpError(409, 'out_of_stock');
        db.run('UPDATE keys_inventory SET used_by_order = ?, used_at = ? WHERE id = ?', row.token, now, inv.id);
        db.run('UPDATE order_items SET delivered_code = ? WHERE id = ?', inv.code, it.id);
      }
      db.run("UPDATE orders SET status = 'delivered', delivered_at = ?, error = NULL, updated_at = ? WHERE id = ?", now, now, row.id);
    });
    notifyTelegram(env, `✅ Delivered <b>${row.token}</b> · key/gift · $${(row.amount_cents / 100).toFixed(2)}`);
  } catch (e) {
    const msg = e.code === 'out_of_stock' ? 'out_of_stock' : 'delivery_failed';
    db.run("UPDATE orders SET status = 'failed', error = ?, updated_at = ? WHERE id = ?", msg, nowIso(), row.id);
  }
  return getRowById(row.id);
}

async function fulfilOrder(orderId) {
  const row = getRowById(orderId);
  if (!row || row.status !== 'processing') return getRowById(orderId);
  const meta = parseMeta(row);
  if (row.kind === 'key') return deliverKeyOrder(row, meta);

  const items = getItems(row.id);
  if (topupProvider.name === 'mock' && env.MOCK_TOPUP_DELAY_MS > 0) await sleep(env.MOCK_TOPUP_DELAY_MS);
  let res;
  try {
    res = await topupProvider.fulfil(row, items);
  } catch (e) {
    res = { status: 'processing', error: 'provider_unreachable' };
  }
  return applyFulfilResult(row.id, res || { status: 'processing' });
}

function expireOrder(row) {
  db.run("UPDATE orders SET status = 'expired', updated_at = ? WHERE id = ? AND status = 'pending_payment'", nowIso(), row.id);
  paymentProvider.closePayment(row).catch(() => {});
}

/** Refresh an order from its provider (throttled). Returns the fresh row (or null). */
async function refreshOrder(token) {
  let row = getRowByToken(token);
  if (!row) return null;
  const now = Date.now();

  if (row.status === 'pending_payment') {
    if (new Date(row.expires_at).getTime() <= now) {
      expireOrder(row);
      return getRowById(row.id);
    }
    if (row.payment_provider !== 'mock') {
      const last = CHECK_THROTTLE.get(row.token) || 0;
      if (now - last > 2500) {
        CHECK_THROTTLE.set(row.token, now);
        try {
          const res = await paymentProvider.checkPayment(row);
          if (res && res.paid) {
            const fresh = await markPaid(row.token, res.ref);
            if (fresh && fresh.status === 'processing') fulfilOrder(fresh.id).catch(() => {});
            row = getRowById(row.id);
          }
        } catch { /* keep pending; next poll retries */ }
      }
    }
  } else if (row.status === 'processing' && row.topup_provider !== 'mock' && typeof topupProvider.check === 'function') {
    const key = 'f:' + row.token;
    const last = CHECK_THROTTLE.get(key) || 0;
    if (now - last > 8000) {
      CHECK_THROTTLE.set(key, now);
      try {
        const res = await topupProvider.check(row);
        if (res && res.status && res.status !== 'processing') applyFulfilResult(row.id, res);
      } catch { /* ignore */ }
    }
  }
  return getRowById(row.id);
}

async function simulatePay(token) {
  if (env.PAYMENT_PROVIDER !== 'mock') throw httpError(403, 'demo_disabled');
  let row = getRowByToken(token);
  if (!row) throw httpError(404, 'not_found');
  if (row.payment_provider !== 'mock') throw httpError(403, 'demo_disabled');
  if (row.status === 'pending_payment' && new Date(row.expires_at).getTime() <= Date.now()) {
    expireOrder(row);
    throw httpError(410, 'order_expired');
  }
  if (row.status === 'pending_payment') {
    row = await markPaid(row.token, 'MOCK-' + row.token.slice(0, 8).toUpperCase());
    await fulfilOrder(row.id);
  } else if (row.status === 'processing') {
    await fulfilOrder(row.id);
  } else if (!['delivered', 'failed'].includes(row.status)) {
    throw httpError(409, 'not_payable');
  }
  return getRowById(row.id);
}

async function cancelOrder(token) {
  const row = getRowByToken(token);
  if (!row) throw httpError(404, 'not_found');
  if (row.status !== 'pending_payment') {
    return { cancelled: false, row, paid: ['processing', 'delivered'].includes(row.status) };
  }
  try { await paymentProvider.closePayment(row); } catch { /* best effort */ }
  db.run("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ? AND status = 'pending_payment'", nowIso(), row.id);
  return { cancelled: true, row: getRowById(row.id) };
}

async function addFeedback(token, text, show) {
  const row = getRowByToken(token);
  if (!row) throw httpError(404, 'not_found');
  const t = String(text || '').trim();
  if (t.length < 2 || t.length > 500) throw httpError(400, 'bad_feedback');
  const meta = parseMeta(row);
  if (meta.feedback) throw httpError(409, 'feedback_already');
  meta.feedback = { text: t, show: !!show, at: nowIso() };
  db.transaction(() => {
    db.run('UPDATE orders SET meta = ?, updated_at = ? WHERE id = ?', JSON.stringify(meta), nowIso(), row.id);
    db.run('INSERT INTO feedback (order_token, text, created_at) VALUES (?, ?, ?)', row.token, t, nowIso());
  });
  return true;
}

function trackRobux(username, robux) {
  if (!validUsername(username)) throw httpError(400, 'bad_user');
  const n = Number(robux);
  if (!Number.isInteger(n) || n < 1) throw httpError(400, 'bad_amount');
  const rows = db.all(
    `SELECT o.token, o.status, o.created_at, i.robux, i.username
       FROM orders o JOIN order_items i ON i.order_id = o.id
      WHERE o.kind = 'robux' AND lower(i.username) = lower(?) AND i.robux = ?
      ORDER BY o.id DESC LIMIT 10`,
    username, n
  );
  return rows.map((r) => ({
    token: r.token, kind: 'robux', st: r.status, status: r.status,
    username: r.username, robux: r.robux, created_at: r.created_at,
  }));
}

// ── Housekeeping ────────────────────────────────────────────
async function expireStale() {
  const stale = db.all("SELECT * FROM orders WHERE status = 'pending_payment' AND expires_at <= ?", nowIso());
  for (const row of stale) expireOrder(row);
  return stale.length;
}

function resumeProcessing() {
  const rows = db.all("SELECT * FROM orders WHERE status = 'processing' AND paid_at IS NOT NULL");
  for (const row of rows) {
    if (row.topup_provider === 'mock') {
      fulfilOrder(row.id).catch(() => {});
    }
  }
}

// ── Admin helpers ───────────────────────────────────────────
function listOrders(limit = 100) {
  const rows = db.all('SELECT * FROM orders ORDER BY id DESC LIMIT ?', Math.min(500, Math.max(1, Number(limit) || 100)));
  return rows.map(serializeOrder);
}

function stats() {
  const byStatus = {};
  for (const r of db.all('SELECT status, COUNT(*) AS c, COALESCE(SUM(amount_cents),0) AS s FROM orders GROUP BY status')) {
    byStatus[r.status] = { count: r.c, cents: r.s };
  }
  const delivered = byStatus.delivered || { count: 0, cents: 0 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayRow = db.get("SELECT COUNT(*) AS c, COALESCE(SUM(amount_cents),0) AS s FROM orders WHERE status = 'delivered' AND delivered_at >= ?", today.toISOString());
  return {
    by_status: byStatus,
    delivered_count: delivered.count,
    delivered_cents: delivered.cents,
    today_delivered_count: todayRow.c,
    today_delivered_cents: todayRow.s,
    orders_total: db.get('SELECT COUNT(*) AS c FROM orders').c,
    pending_payment: (byStatus.pending_payment || { count: 0 }).count,
    processing: (byStatus.processing || { count: 0 }).count,
    failed: (byStatus.failed || { count: 0 }).count,
  };
}

module.exports = {
  // creation
  createRobuxOrder, createGameOrder, createKeyOrder,
  // query / transitions
  getRowByToken, serializeOrder, refreshOrder, simulatePay, cancelOrder,
  addFeedback, trackRobux,
  // maintenance
  expireStale, resumeProcessing, listOrders, stats,
  markPaid, fulfilOrder, applyFulfilResult, getRowById,
  httpError,
};
