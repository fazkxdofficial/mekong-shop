'use strict';
/**
 * Tiny .env loader + typed config. No npm dependencies.
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function loadDotEnv(file = path.join(ROOT, '.env')) {
  if (!fs.existsSync(file)) return;
  const raw = fs.readFileSync(file, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const s = line.trim();
    if (!s || s.startsWith('#')) continue;
    const eq = s.indexOf('=');
    if (eq < 1) continue;
    const key = s.slice(0, eq).trim();
    let val = s.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadDotEnv();

function jsonEnv(name, fallback) {
  const raw = process.env[name];
  if (!raw) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}

const env = {
  ROOT,
  PORT: parseInt(process.env.PORT || '3000', 10),
  HOST: process.env.HOST || '0.0.0.0',
  PUBLIC_URL: (process.env.PUBLIC_URL || '').replace(/\/+$/, ''),
  DB_FILE: path.resolve(ROOT, process.env.DB_FILE || './data/shop.db'),
  NODE_ENV: process.env.NODE_ENV || 'development',

  SHOP_NAME: process.env.SHOP_NAME || 'Mekong Shop',
  SUPPORT_USERNAME: process.env.SUPPORT_USERNAME || 'mekong_support',
  GROUP_URL: process.env.GROUP_URL || 'https://t.me/mekongshop',
  BOT_USERNAME: process.env.BOT_USERNAME || 'mekongshopbot',

  ADMIN_TOKEN: process.env.ADMIN_TOKEN || 'change-me-admin-token',

  PAYMENT_PROVIDER: (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase(),
  MOCK_BAKONG_ACCOUNT: process.env.MOCK_BAKONG_ACCOUNT || 'mekongdemo@devb',
  MOCK_MERCHANT_NAME: process.env.MOCK_MERCHANT_NAME || 'MEKONG SHOP',
  KHQR_PAYEE_NAME: process.env.KHQR_PAYEE_NAME || process.env.MOCK_MERCHANT_NAME || 'MEKONG SHOP',

  PAYWAY_BASE_URL: (process.env.PAYWAY_BASE_URL || 'https://checkout-sandbox.payway.com.kh').replace(/\/+$/, ''),
  PAYWAY_MERCHANT_ID: process.env.PAYWAY_MERCHANT_ID || '',
  PAYWAY_API_KEY: process.env.PAYWAY_API_KEY || '',
  PAYWAY_QR_TEMPLATE: process.env.PAYWAY_QR_TEMPLATE || 'template1',
  // PayWay's current docs say req_time is UTC (offset 0). Older PayWay guides/sample
  // code use Cambodia time (UTC+7) — set PAYWAY_TZ_OFFSET_MIN=420 if your account/sandbox needs it.
  PAYWAY_TZ_OFFSET_MIN: parseInt(process.env.PAYWAY_TZ_OFFSET_MIN || '0', 10),

  TOPUP_PROVIDER: (process.env.TOPUP_PROVIDER || 'mock').toLowerCase(),
  MOCK_TOPUP_DELAY_MS: parseInt(process.env.MOCK_TOPUP_DELAY_MS || '1500', 10),

  FARAMENG_BASE_URL: (process.env.FARAMENG_BASE_URL || 'https://www.farameng.site').replace(/\/+$/, ''),
  FARAMENG_API_KEY: process.env.FARAMENG_API_KEY || '',
  FARAMENG_GAMES: jsonEnv('FARAMENG_GAMES_JSON', {
    mlbb: { provider: 'smileone', region: 'ph', game: 'mobilelegends' },
    freefire: { provider: 'garena', region: 'sg', game: 'freefire' },
  }),

  TOPIX_BASE_URL: (process.env.TOPIX_BASE_URL || 'https://api.topix.one').replace(/\/+$/, ''),
  TOPIX_API_KEY: process.env.TOPIX_API_KEY || '',
  TOPIX_GAMES: jsonEnv('TOPIX_GAMES_JSON', {
    mlbb: { game: 'mlbb', server_field: 'serverid' },
    freefire: { game: 'freefire', server_field: '' },
    ros: { game: 'ros', server_field: '' },
  }),

  ROBLOX_LOOKUP: (process.env.ROBLOX_LOOKUP || 'mock').toLowerCase(),

  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',
  TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || '',
};

module.exports = env;
