'use strict';
/**
 * Farameng aggregator adapter — https://www.farameng.site/docs
 * Places game top-ups on connected Smile.One / Garena / Midasbuy / NetEase accounts.
 *
 *   GET  {base}/api/v2/check-id?provider=&region=&game=&user_id=&zone_id=
 *   POST {base}/api/v2/orders        { provider, region, game, product_id, user_id, zone_id, reference }
 *   GET  {base}/api/v2/orders/{ref}
 * Auth: x-api-key: <FARAMENG_API_KEY>
 *
 * game_packs.provider_ref must hold the aggregator's product_id for the pack.
 * Per-game mapping lives in FARAMENG_GAMES_JSON (see .env.example).
 */
const env = require('../env');

function mapping(game) {
  const m = env.FARAMENG_GAMES[game];
  if (!m) return null;
  return m;
}

async function call(method, path, body) {
  if (!env.FARAMENG_API_KEY) throw new Error('Farameng API key is not configured');
  const res = await fetch(env.FARAMENG_BASE_URL + path, {
    method,
    headers: { 'x-api-key': env.FARAMENG_API_KEY, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function mapStatus(s) {
  const v = String(s || '').toLowerCase();
  if (v === 'success' || v === 'delivered' || v === 'completed') return 'delivered';
  if (v === 'failed' || v === 'error') return 'failed';
  return 'processing'; // needs_review, partial, pending
}

module.exports = {
  name: 'farameng',

  async lookupPlayer({ game, userId, zone }) {
    const m = mapping(game);
    if (!m) return { ok: false, error: 'unsupported_game' };
    const q = new URLSearchParams({
      provider: m.provider, region: m.region, game: m.game, user_id: userId,
    });
    if (zone) q.set('zone_id', zone);
    try {
      const { json } = await call('GET', `/api/v2/check-id?${q.toString()}`);
      if (!json.success) return { ok: false, error: json.error || 'not_found' };
      const d = json.data || json;
      return { ok: true, nickname: d.nickname || d.name || null, raw: d };
    } catch (e) {
      return { ok: false, error: 'provider_unreachable' };
    }
  },

  async fulfil(order, items) {
    const item = items[0];
    const m = mapping(item.game_code);
    if (!m) return { status: 'failed', error: `No Farameng mapping for game "${item.game_code}"` };
    if (!item.provider_ref) return { status: 'failed', error: 'Pack has no provider_ref (supplier SKU)' };
    const body = {
      provider: m.provider,
      region: m.region,
      game: m.game,
      product_id: String(item.provider_ref),
      user_id: String(item.username),
      reference: order.token,
    };
    if (item.zone) body.zone_id = String(item.zone);
    try {
      const { status, json } = await call('POST', '/api/v2/orders', body);
      const o = json.order || {};
      if (status === 201 || status === 200) {
        const st = mapStatus(o.status);
        return { status: st, ref: o.id || o.upstream_order_id || null, error: st === 'failed' ? (json.error || 'Order failed') : null };
      }
      return { status: 'failed', error: json.error || `HTTP ${status}`, ref: o.id || null };
    } catch (e) {
      // Network timeout: do NOT fail blindly — supplier may have accepted it.
      return { status: 'processing', error: 'timeout' };
    }
  },

  async check(order) {
    try {
      const { json } = await call('GET', `/api/v2/orders/${encodeURIComponent(order.token)}`);
      const o = json.order || json;
      if (!o || !o.status) return null;
      return { status: mapStatus(o.status), ref: o.upstream_order_id || o.id || null };
    } catch {
      return null;
    }
  },
};
