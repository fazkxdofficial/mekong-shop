'use strict';
/**
 * Topix.one reseller adapter — https://topix.one
 *
 *   POST {base}/topix_reseller_topup_api
 *   { api_key, game, userid, serverid?, denom, reference }
 *
 * `denom` is the package code shown in Topix's console; put it in
 * game_packs.provider_ref. Per-game mapping: TOPIX_GAMES_JSON (.env.example).
 *
 * NOTE: Topix's public page shows the order call; the balance / status /
 * player-check calls are documented inside the console after signup. This
 * adapter treats unknown answers as "processing" (never auto-fails a possibly
 * delivered order) and lets you resolve it from the admin panel.
 */
const env = require('../env');

async function call(path, body) {
  if (!env.TOPIX_API_KEY) throw new Error('Topix API key is not configured');
  const res = await fetch(env.TOPIX_BASE_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

function mapStatus(json) {
  const s = String(json.status || json.result || json.data?.status || '').toLowerCase();
  const ok = json.success === true || json.ok === true || s === 'success' || s === 'completed' || s === 'delivered' || s === 'done';
  const fail = s === 'failed' || s === 'error' || s === 'canceled' || s === 'cancelled';
  if (ok) return 'delivered';
  if (fail) return 'failed';
  return 'processing';
}

module.exports = {
  name: 'topix',

  async lookupPlayer({ game, userId }) {
    // Topix validates the player when the order is placed. Return OK without
    // a nickname so the customer can still submit the ID.
    const m = env.TOPIX_GAMES[game];
    if (!m) return { ok: false, error: 'unsupported_game' };
    if (!userId) return { ok: false, error: 'bad_user' };
    return { ok: true, nickname: null, note: 'Checked by supplier on delivery' };
  },

  async fulfil(order, items) {
    const item = items[0];
    const m = env.TOPIX_GAMES[item.game_code];
    if (!m) return { status: 'failed', error: `No Topix mapping for game "${item.game_code}"` };
    if (!item.provider_ref) return { status: 'failed', error: 'Pack has no provider_ref (denom code)' };
    const body = {
      api_key: env.TOPIX_API_KEY,
      game: m.game,
      userid: String(item.username),
      denom: String(item.provider_ref),
      reference: order.token,
    };
    if (m.server_field && item.zone) body[m.server_field] = String(item.zone);
    try {
      const { json } = await call('/topix_reseller_topup_api', body);
      const st = mapStatus(json);
      return {
        status: st,
        ref: json.reference || json.order_id || json.id || null,
        error: st === 'failed' ? (json.message || json.error || 'Order rejected') : null,
      };
    } catch (e) {
      return { status: 'processing', error: 'timeout' };
    }
  },
};
