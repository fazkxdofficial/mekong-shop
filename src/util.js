'use strict';
const crypto = require('node:crypto');

/** Generate a URL-safe order/thread token (16 chars: [A-Za-z0-9_-]). */
function makeToken(bytes = 12) {
  return crypto.randomBytes(bytes).toString('base64url');
}

function sha256(s) {
  return crypto.createHash('sha256').update(String(s)).digest('hex');
}

function hmacSha512Base64(data, key) {
  return crypto.createHmac('sha512', key).update(data).digest('base64');
}

/** UTC timestamp formatted as YYYYMMDDHHmmss, shifted by tzOffsetMin (PayWay wants Cambodia time). */
function paywayTime(date = new Date(), tzOffsetMin = 0) {
  const d = new Date(date.getTime() + tzOffsetMin * 60000);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function nowIso() {
  return new Date().toISOString();
}

function usd(cents) {
  return (Math.round(cents) / 100).toFixed(2);
}

/** Deterministic non-crypto hash for mock data (FNV-1a). */
function hashNum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < String(str).length; i++) {
    h ^= String(str).charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function pick(arr, n) {
  return arr[n % arr.length];
}

function validUsername(u) {
  return typeof u === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(u);
}

function validPlayerId(v) {
  return typeof v === 'string' && /^[A-Za-z0-9_.-]{2,32}$/.test(v);
}

function validZone(v) {
  return v == null || v === '' || /^[A-Za-z0-9_.-]{1,12}$/.test(String(v));
}

// ── In-memory fixed-window rate limiter ─────────────────────
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.reset <= now) {
    b = { count: 0, reset: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  return b.count <= limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.reset <= now) buckets.delete(k);
}, 60000).unref();

/** Read + parse JSON body with a size cap. Returns null on bad JSON. */
function readJson(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        const v = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        resolve(v && typeof v === 'object' ? v : {});
      } catch {
        resolve(null);
      }
    });
    req.on('error', reject);
  });
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

/** Fire-and-forget Telegram notification (no-op when not configured). */
async function notifyTelegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' }),
      signal: AbortSignal.timeout(8000),
    });
  } catch { /* notifications are best-effort */ }
}

module.exports = {
  makeToken, sha256, hmacSha512Base64, paywayTime, nowIso, usd, hashNum, pick,
  validUsername, validPlayerId, validZone, rateLimit, readJson, clientIp, notifyTelegram,
};
