'use strict';
/**
 * Catalogue + pricing + player lookups.
 * All money is stored in integer USD cents.
 */
const db = require('./db');
const env = require('./env');
const { provider: topupProvider } = require('./topup');
const { validUsername, validPlayerId, validZone, hashNum, pick } = require('./util');

// ── Robux settings / pricing ────────────────────────────────
function robuxSettings() {
  return { ...db.DEFAULT_ROBUX, ...db.getSetting('robux', db.DEFAULT_ROBUX) };
}

function activeSale(r) {
  const s = r.sale;
  if (!s || typeof s !== 'object') return null;
  const pct = Math.round(+s.pct);
  if (!(pct >= 1 && pct <= 50)) return null;
  if (!s.ends_at || new Date(s.ends_at).getTime() <= Date.now()) return null;
  return { pct, ends_at: s.ends_at };
}

function salePrice(cents, sale) {
  return sale ? Math.max(1, Math.round((cents * (100 - sale.pct)) / 100)) : cents;
}

function publicRobuxConfig() {
  const r = robuxSettings();
  const sale = activeSale(r);
  const prices = (r.prices || []).map((p) => {
    const base = Math.round(p.price);
    const now = salePrice(base, sale);
    return {
      robux: p.robux,
      price: now / 100,
      price_cents: now,
      was: sale ? base / 100 : null,
      available: !!p.available,
    };
  });
  const per100Raw = Math.round(r.per100);
  const per100 = salePrice(per100Raw, sale);
  return {
    prices,
    custom_min: r.custom_min,
    custom_max: r.custom_max,
    per100: per100 / 100,
    per100_cents: per100,
    per100_was: sale ? per100Raw / 100 : null,
    stock: r.stock,
    in_stock: !!r.in_stock,
    preorder: !!r.preorder,
    pay_seconds: r.pay_seconds || 900,
    payment_methods: ['aba'],
    default_payment_method: 'aba',
    support: env.SUPPORT_USERNAME,
    group: env.GROUP_URL,
    bot: env.BOT_USERNAME,
    admin: '',
    sale: sale
      ? { pct: sale.pct, ends_at: sale.ends_at, left: Math.max(1, Math.floor((new Date(sale.ends_at).getTime() - Date.now()) / 1000)) }
      : null,
    demo: env.PAYMENT_PROVIDER === 'mock',
    payment_provider: env.PAYMENT_PROVIDER,
    topup_provider: env.TOPUP_PROVIDER,
  };
}

/** @returns {{ok:true, cents:number}|{ok:false, error:string}} */
function quoteRobux(robux) {
  const r = robuxSettings();
  const sale = activeSale(r);
  const n = Number(robux);
  if (!Number.isInteger(n)) return { ok: false, error: 'bad_amount' };
  if (n < r.custom_min || n > r.custom_max) return { ok: false, error: 'bad_amount' };
  if (!r.in_stock && !r.preorder) return { ok: false, error: 'out_of_stock' };
  const pack = (r.prices || []).find((p) => Number(p.robux) === n);
  let base;
  if (pack) {
    if (!pack.available) return { ok: false, error: 'unavailable' };
    base = Math.round(pack.price);
  } else {
    base = Math.round((n * Math.round(r.per100)) / 100);
  }
  const cents = salePrice(base, sale);
  if (!(cents > 0)) return { ok: false, error: 'bad_amount' };
  return { ok: true, cents, was_cents: base };
}

// ── Games ───────────────────────────────────────────────────
function gamesConfig() {
  const games = db.all('SELECT * FROM games WHERE active = 1 ORDER BY sort, code');
  return games.map((g) => ({
    code: g.code,
    name: g.name,
    currency: g.currency_label,
    needs_zone: !!g.needs_zone,
    color: g.color,
    emoji: g.emoji,
    packs: db.all('SELECT * FROM game_packs WHERE game_code = ? AND active = 1 ORDER BY sort, id', g.code).map((p) => ({
      id: p.id,
      name: p.name,
      amount: p.amount,
      price: p.price_cents / 100,
      price_cents: p.price_cents,
      stock: p.stock,
      available: p.stock == null || p.stock > 0,
      provider_ref: p.provider_ref || '',
    })),
  }));
}

function gameByCode(code) {
  return db.get('SELECT * FROM games WHERE code = ? AND active = 1', String(code || ''));
}

function packById(id) {
  return db.get('SELECT * FROM game_packs WHERE id = ? AND active = 1', Number(id));
}

// ── Keys / Gift cards ───────────────────────────────────────
function keyProductRow(kind) {
  return db.all('SELECT * FROM keys_products WHERE kind = ? AND active = 1 ORDER BY sort, id', kind).map((r) => {
    const stock = db.get('SELECT COUNT(*) AS c FROM keys_inventory WHERE product_id = ? AND used_by_order IS NULL', r.id).c;
    let features = [];
    try { features = JSON.parse(r.features || '[]'); } catch { /* ignore */ }
    return {
      id: r.id,
      kind: r.kind,
      name: r.name,
      badge: r.badge,
      descr: r.descr,
      price: r.price_cents / 100,
      price_cents: r.price_cents,
      stock,
      available: stock > 0,
      features,
    };
  });
}

function keysConfig() {
  return { products: keyProductRow('key'), gifts: keyProductRow('gift') };
}

function keyProduct(id) {
  const r = db.get('SELECT * FROM keys_products WHERE id = ? AND active = 1', Number(id));
  if (!r) return null;
  const stock = db.get('SELECT COUNT(*) AS c FROM keys_inventory WHERE product_id = ? AND used_by_order IS NULL', r.id).c;
  return { ...r, stock };
}

// ── Player / username lookups ───────────────────────────────
const DISPLAY_A = ['Cool', 'Pro', 'Srey', 'Pich', 'Lucky', 'Dragon', 'Shadow', 'Happy', 'Mango', 'Mekong', 'Angkor', 'Kulen', 'Naga', 'Phnom'];
const DISPLAY_B = ['Kid', 'Gamer', 'Boi', 'Dev', 'Master', 'Queen', 'King', 'Ninja', 'Tiger', 'Player', 'Knight', 'Sniper'];

async function lookupRoblox(username) {
  if (!validUsername(username)) return { ok: false, error: 'bad_user' };
  if (env.ROBLOX_LOOKUP === 'live') {
    try {
      const r = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
        signal: AbortSignal.timeout(6000),
      });
      const j = await r.json();
      const u = Array.isArray(j.data) ? j.data[0] : null;
      if (!u) return { ok: false, error: 'not_found' };
      let avatar = null;
      try {
        const t = await fetch(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png&isCircular=true`,
          { signal: AbortSignal.timeout(6000) }
        );
        const tj = await t.json();
        avatar = tj?.data?.[0]?.imageUrl || null;
      } catch { /* avatar is optional */ }
      return { ok: true, name: u.name, display: u.displayName || u.name, id: u.id, avatar, discount: null, limit_until: 0 };
    } catch { /* network error → fall back to offline mock */ }
  }
  const n = hashNum(username.toLowerCase());
  return {
    ok: true,
    name: username,
    display: `${pick(DISPLAY_A, n)}${pick(DISPLAY_B, n >> 5)}${10 + (n % 89)}`,
    id: 1000000 + (n % 9000000),
    avatar: null,
    discount: null,
    limit_until: 0,
    mock: true,
  };
}

async function lookupGame(game, userId, zone) {
  const g = gameByCode(game);
  if (!g) return { ok: false, error: 'bad_game' };
  const uid = String(userId || '').trim();
  const z = String(zone == null ? '' : zone).trim();
  if (!validPlayerId(uid)) return { ok: false, error: 'bad_id' };
  if (g.needs_zone && !z) return { ok: false, error: 'bad_zone' };
  if (z && !validZone(z)) return { ok: false, error: 'bad_zone' };
  const res = await topupProvider.lookupPlayer({ game: g.code, gameDef: g, userId: uid, zone: z || null });
  if (!res || !res.ok) return { ok: false, error: (res && res.error) || 'not_found' };
  return {
    ok: true,
    game: g.code,
    user_id: uid,
    zone: g.needs_zone ? z : null,
    nickname: res.nickname || null,
    local_name: res.local_name || null,
    note: res.note || null,
  };
}

module.exports = {
  robuxSettings, publicRobuxConfig, quoteRobux, activeSale,
  gamesConfig, gameByCode, packById,
  keysConfig, keyProduct,
  lookupRoblox, lookupGame,
};
