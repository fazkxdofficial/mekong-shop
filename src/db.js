'use strict';
/**
 * SQLite storage using Node's built-in `node:sqlite` (no npm packages).
 * Creates the schema and seeds the demo catalogue on first run.
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

let db = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS games (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  currency_label TEXT NOT NULL DEFAULT 'Diamonds',
  needs_zone INTEGER NOT NULL DEFAULT 0,
  color TEXT NOT NULL DEFAULT '#2563eb',
  emoji TEXT NOT NULL DEFAULT '🎮',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS game_packs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_code TEXT NOT NULL,
  name TEXT NOT NULL,
  amount INTEGER,
  price_cents INTEGER NOT NULL,
  stock INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  provider_ref TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (game_code) REFERENCES games(code)
);

CREATE TABLE IF NOT EXISTS keys_products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('key','gift')),
  name TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  descr TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL,
  features TEXT NOT NULL DEFAULT '[]',
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS keys_inventory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  code TEXT NOT NULL UNIQUE,
  used_by_order TEXT,
  used_at TEXT,
  FOREIGN KEY (product_id) REFERENCES keys_products(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_payment',
  payment_method TEXT NOT NULL DEFAULT 'aba',
  payment_provider TEXT NOT NULL DEFAULT 'mock',
  topup_provider TEXT NOT NULL DEFAULT 'mock',
  amount_cents INTEGER NOT NULL,
  qr_payload TEXT,
  qr_image TEXT,
  deep_link TEXT,
  provider_ref TEXT,
  error TEXT,
  meta TEXT NOT NULL DEFAULT '{}',
  expires_at TEXT NOT NULL,
  paid_at TEXT,
  delivered_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  game_code TEXT,
  product_id INTEGER,
  name TEXT NOT NULL,
  username TEXT,
  zone TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  unit_price_cents INTEGER NOT NULL DEFAULT 0,
  robux INTEGER,
  delivered_code TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  shown INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_token TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_threads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT 'Customer',
  rating INTEGER,
  note TEXT,
  created_at TEXT NOT NULL,
  last_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thread_id INTEGER NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('customer','admin','bot')),
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (thread_id) REFERENCES chat_threads(id)
);
CREATE INDEX IF NOT EXISTS idx_chat_msgs ON chat_messages(thread_id, id);
`;

// ── Wrappers ────────────────────────────────────────────────
function get(sql, ...params) { return db.prepare(sql).get(...params); }
function all(sql, ...params) { return db.prepare(sql).all(...params); }
function run(sql, ...params) { return db.prepare(sql).run(...params); }

function getSetting(key, fallback) {
  const row = get('SELECT value FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try { return JSON.parse(row.value); } catch { return fallback; }
}
function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, JSON.stringify(value));
}

function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

// ── Seed ────────────────────────────────────────────────────
const DEFAULT_ROBUX = {
  prices: [
    { robux: 50, price: 50, available: true },
    { robux: 100, price: 100, available: true },
    { robux: 200, price: 200, available: true },
    { robux: 300, price: 300, available: true },
    { robux: 400, price: 400, available: true },
    { robux: 500, price: 500, available: true },
  ],
  per100: 100,            // cents per 100 Robux (custom amounts)
  custom_min: 10,
  custom_max: 5000,
  stock: null,            // Robux stock; null = unlimited
  in_stock: true,
  preorder: false,
  pay_seconds: 900,       // QR/payment window
  sale: null,             // { pct: 10, ends_at: ISO }
};

const GAMES = [
  {
    code: 'mlbb', name: 'Mobile Legends', currency_label: 'Diamonds', needs_zone: 1,
    color: '#123a5c', emoji: '💎', sort: 1,
    packs: [
      ['86 Diamonds', 86, 145, null, 'mlbb-86'],
      ['172 Diamonds', 172, 280, null, 'mlbb-172'],
      ['257 Diamonds', 257, 410, null, 'mlbb-257'],
      ['344 Diamonds', 344, 550, null, 'mlbb-344'],
      ['514 Diamonds', 514, 820, null, 'mlbb-514'],
      ['706 Diamonds', 706, 1100, null, 'mlbb-706'],
      ['1050 Diamonds', 1050, 1650, null, 'mlbb-1050'],
      ['2195 Diamonds', 2195, 3300, 25, 'mlbb-2195'],
    ],
  },
  {
    code: 'ros', name: 'Rules of Survival', currency_label: 'Diamonds', needs_zone: 0,
    color: '#2a2f3a', emoji: '🎯', sort: 2,
    packs: [
      ['60 Diamonds', 60, 99, null, 'ros-60'],
      ['300 Diamonds', 300, 450, null, 'ros-300'],
      ['980 Diamonds', 980, 1400, null, 'ros-980'],
      ['1980 Diamonds', 1980, 2700, null, 'ros-1980'],
      ['3280 Diamonds', 3280, 4400, null, 'ros-3280'],
      ['6480 Diamonds', 6480, 8500, null, 'ros-6480'],
    ],
  },
  {
    code: 'freefire', name: 'Free Fire', currency_label: 'Diamonds', needs_zone: 0,
    color: '#1e1546', emoji: '🔥', sort: 3,
    packs: [
      ['100 Diamonds', 100, 95, null, 'ff-100'],
      ['310 Diamonds', 310, 450, null, 'ff-310'],
      ['520 Diamonds', 520, 750, null, 'ff-520'],
      ['1060 Diamonds', 1060, 1480, null, 'ff-1060'],
      ['2180 Diamonds', 2180, 2950, null, 'ff-2180'],
      ['5600 Diamonds', 5600, 7400, null, 'ff-5600'],
    ],
  },
];

const KEYS_PRODUCTS = [
  { kind: 'gift', name: 'Roblox Gift Card $5', badge: '5 USD', descr: 'Redeem at roblox.com/redeem for 400 Robux or items.', price_cents: 520, features: ['Instant code delivery', 'US region', 'Redeem at roblox.com/redeem'], sort: 1, codes: ['DEMO-RBX5-AAAA-1111', 'DEMO-RBX5-BBBB-2222', 'DEMO-RBX5-CCCC-3333'] },
  { kind: 'gift', name: 'Roblox Gift Card $10', badge: '10 USD', descr: 'Redeem at roblox.com/redeem for 800 Robux or items.', price_cents: 1020, features: ['Instant code delivery', 'US region', 'Redeem at roblox.com/redeem'], sort: 2, codes: ['DEMO-RBX10-AAAA-1111', 'DEMO-RBX10-BBBB-2222'] },
  { kind: 'key', name: 'Windows 11 Pro Key', badge: 'Retail', descr: 'Genuine retail licence key, activate online.', price_cents: 1490, features: ['Lifetime licence', '1 PC', 'Email support'], sort: 1, codes: ['DEMO-WIN11-AAAA-1111', 'DEMO-WIN11-BBBB-2222', 'DEMO-WIN11-CCCC-3333'] },
  { kind: 'key', name: 'Office 2021 Pro Plus Key', badge: 'Bind', descr: 'Bind to your Microsoft account.', price_cents: 1990, features: ['Lifetime licence', '1 PC', 'Instant delivery'], sort: 2, codes: ['DEMO-OFF21-AAAA-1111', 'DEMO-OFF21-BBBB-2222'] },
];

const REVIEWS = [
  ['Sokha', 'បង់តាម ABA ហើយ Robux ចូលលឿនណាស់ អរគុណ!', 5],
  ['Dara', 'MLBB Diamond ចូលក្នុង ១ នាទី។ តម្លៃសមរម្យ។', 5],
  ['Vanna', 'First time buying here — smooth and the QR was easy to scan.', 5],
  ['Piseth', 'Free Fire 310 ចូលភ្លាមៗ តាម Player ID ងាយស្រួល។', 5],
  ['Maly', 'Support replies fast on Telegram. Trusted shop 👍', 5],
];

function seed() {
  const now = new Date().toISOString();
  transaction(() => {
    if (!get('SELECT 1 AS x FROM settings WHERE key = ?', 'robux')) {
      setSetting('robux', DEFAULT_ROBUX);
    }
    if (!get('SELECT 1 AS x FROM games LIMIT 1')) {
      for (const g of GAMES) {
        run('INSERT INTO games (code, name, currency_label, needs_zone, color, emoji, active, sort) VALUES (?,?,?,?,?,?,1,?)',
          g.code, g.name, g.currency_label, g.needs_zone, g.color, g.emoji, g.sort);
        let i = 0;
        for (const [name, amount, price, stock, ref] of g.packs) {
          run('INSERT INTO game_packs (game_code, name, amount, price_cents, stock, active, sort, provider_ref) VALUES (?,?,?,?,?,1,?,?)',
            g.code, name, amount, price, stock, i++, ref);
        }
      }
    }
    if (!get('SELECT 1 AS x FROM keys_products LIMIT 1')) {
      for (const p of KEYS_PRODUCTS) {
        const r = run('INSERT INTO keys_products (kind, name, badge, descr, price_cents, features, active, sort) VALUES (?,?,?,?,?,?,1,?)',
          p.kind, p.name, p.badge, p.descr, p.price_cents, JSON.stringify(p.features), p.sort);
        for (const code of p.codes) {
          run('INSERT INTO keys_inventory (product_id, code) VALUES (?, ?)', Number(r.lastInsertRowid), code);
        }
      }
    }
    if (!get('SELECT 1 AS x FROM reviews LIMIT 1')) {
      for (const [name, text, rating] of REVIEWS) {
        run('INSERT INTO reviews (name, text, rating, shown, created_at) VALUES (?,?,?,1,?)', name, text, rating, now);
      }
    }
  });
}

function init(dbFile) {
  if (dbFile !== ':memory:') fs.mkdirSync(path.dirname(dbFile), { recursive: true });
  db = new DatabaseSync(dbFile);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  seed();
  return module.exports;
}

function close() {
  if (db) { db.close(); db = null; }
}

module.exports = {
  init, close, get, all, run, transaction,
  getSetting, setSetting,
  DEFAULT_ROBUX,
};
