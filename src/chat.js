'use strict';
/**
 * Minimal support chat: customer thread (token in localStorage, sent as X-Chat),
 * polling, auto-acknowledgement, and admin replies from /admin.
 */
const db = require('./db');
const env = require('./env');
const { makeToken, nowIso } = require('./util');

const GREETING_KM = 'សួស្តី! 👋 យើងនៅទីនេះ 24/7។ តើមានអ្វីអោយជួយ?';
const GREETING_EN = 'Hi! 👋 We are here 24/7. How can we help?';
const AUTO_ACK_KM = 'បានទទួលសារ ✅ បុគ្គលិកនឹងឆ្លើយតបក្នុងពេលឆាប់ៗ។ បើបន្ទាន់ សូមផ្ញើលេខ Order មកទីនេះ។';
const AUTO_ACK_EN = 'Message received ✅ A support agent will reply shortly. For urgent cases, send your order number.';

function err(status, code) {
  return Object.assign(new Error(code), { status, code });
}

function getThread(token) {
  if (!token) return null;
  return db.get('SELECT * FROM chat_threads WHERE token = ?', String(token));
}

function config() {
  return { ok: true, enabled: true, greeting: GREETING_EN, greeting_km: GREETING_KM, name: env.SHOP_NAME, support: env.SUPPORT_USERNAME };
}

function createThread(name) {
  const token = makeToken(12);
  const now = nowIso();
  const nm = String(name || 'Customer').trim().slice(0, 40) || 'Customer';
  db.run('INSERT INTO chat_threads (token, name, created_at, last_at) VALUES (?, ?, ?, ?)', token, nm, now, now);
  return { ok: true, token, greeting: GREETING_EN, greeting_km: GREETING_KM };
}

function send(token, body) {
  const th = getThread(token);
  if (!th) throw err(404, 'no_thread');
  const text = String((body && body.text) || '').trim().slice(0, 1000);
  if (text.length < 1) throw err(400, 'empty');
  const now = nowIso();
  const r = db.run('INSERT INTO chat_messages (thread_id, sender, text, created_at) VALUES (?, ?, ?, ?)', th.id, 'customer', text, now);
  db.run('UPDATE chat_threads SET last_at = ? WHERE id = ?', now, th.id);
  const count = db.get("SELECT COUNT(*) AS c FROM chat_messages WHERE thread_id = ? AND sender = 'customer'", th.id).c;
  if (count === 1) {
    const lang = body && body.lang === 'km' ? 'km' : 'en';
    db.run('INSERT INTO chat_messages (thread_id, sender, text, created_at) VALUES (?, ?, ?, ?)',
      th.id, 'bot', lang === 'km' ? AUTO_ACK_KM : AUTO_ACK_EN, nowIso());
  }
  return { ok: true, id: Number(r.lastInsertRowid) };
}

function poll(token, after) {
  const th = getThread(token);
  if (!th) throw err(404, 'no_thread');
  const a = Math.max(0, parseInt(after, 10) || 0);
  const rows = db.all('SELECT id, sender, text, created_at FROM chat_messages WHERE thread_id = ? AND id > ? ORDER BY id LIMIT 100', th.id, a);
  return {
    ok: true,
    messages: rows.map((m) => ({ id: m.id, from: m.sender, sender: m.sender, text: m.text, at: m.created_at })),
  };
}

function rate(token, body) {
  const th = getThread(token);
  if (!th) throw err(404, 'no_thread');
  const r = parseInt(body && body.r, 10);
  if (!(r >= 1 && r <= 5)) throw err(400, 'bad_rating');
  const note = String((body && body.note) || '').slice(0, 500);
  db.run('UPDATE chat_threads SET rating = ?, note = ? WHERE id = ?', r, note, th.id);
  return { ok: true };
}

// ── Admin ───────────────────────────────────────────────────
function adminThreads() {
  const rows = db.all(
    `SELECT t.id, t.token, t.name, t.rating, t.note, t.created_at, t.last_at,
            (SELECT text FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.id DESC LIMIT 1) AS last_text,
            (SELECT COUNT(*) FROM chat_messages m WHERE m.thread_id = t.id) AS msg_count
       FROM chat_threads t ORDER BY t.last_at DESC LIMIT 100`
  );
  return rows;
}

function adminMessages(token) {
  const th = getThread(token);
  if (!th) throw err(404, 'not_found');
  const msgs = db.all('SELECT id, sender, text, created_at FROM chat_messages WHERE thread_id = ? ORDER BY id', th.id);
  return { ok: true, thread: { token: th.token, name: th.name, rating: th.rating, note: th.note }, messages: msgs.map((m) => ({ id: m.id, from: m.sender, sender: m.sender, text: m.text, at: m.created_at })) };
}

function adminReply(token, body) {
  const th = getThread(token);
  if (!th) throw err(404, 'not_found');
  const text = String((body && body.text) || '').trim().slice(0, 1000);
  if (!text) throw err(400, 'empty');
  const now = nowIso();
  const r = db.run('INSERT INTO chat_messages (thread_id, sender, text, created_at) VALUES (?, ?, ?, ?)', th.id, 'admin', text, now);
  db.run('UPDATE chat_threads SET last_at = ? WHERE id = ?', now, th.id);
  return { ok: true, id: Number(r.lastInsertRowid) };
}

module.exports = { config, createThread, send, poll, rate, adminThreads, adminMessages, adminReply };
