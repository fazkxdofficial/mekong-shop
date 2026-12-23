'use strict';
/**
 * Mock top-up provider — used for local development and the public demo.
 * Player lookups return deterministic nicknames; orders are always delivered.
 */
const { hashNum, pick } = require('../util');

const ADJ = ['Pro', 'Dark', 'King', 'Queen', 'Ace', 'Shadow', 'Lucky', 'Epic', 'Toxic', 'Fury', 'Noob', 'Sniper', 'Ninja', 'Dragon'];
const NOUN = ['Hunter', 'Gamer', 'Slayer', 'Legend', 'Knight', 'Boss', 'Wolf', 'Phoenix', 'Mamba', 'Tiger', 'Ghost', 'Master'];
const KH = ['Sokha', 'Dara', 'Vanna', 'Piseth', 'Maly', 'Bopha', 'Rithy', 'Sreyneang', 'Kosal', 'Chenda', 'Visal', 'Meymey'];

function mockNickname(seed) {
  const n = hashNum(seed);
  return `${pick(ADJ, n)}${pick(NOUN, n >> 4)}${10 + (n % 89)}`;
}

module.exports = {
  name: 'mock',

  async lookupPlayer({ game, userId, zone }) {
    const seed = `${game}:${userId}:${zone || ''}`;
    // 3% of IDs are simulated as "not found" so the error state can be tested.
    if (hashNum('nf:' + seed) % 100 < 3) return { ok: false, error: 'not_found' };
    const local = hashNum(seed) % 3 === 0 ? pick(KH, hashNum(seed)) : null;
    return { ok: true, nickname: mockNickname(seed), local_name: local, note: 'Demo lookup' };
  },

  async fulfil(order, items) {
    return {
      status: 'delivered',
      ref: 'MOCK-' + order.token.toUpperCase(),
      note: `Demo delivery for ${items.length} item(s)`,
    };
  },
};
