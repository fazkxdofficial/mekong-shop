'use strict';
/**
 * QR helpers: QR Code -> SVG (vendored MIT "qrcode-generator" by Kazuhiko Arase)
 * and a minimal EMVCo / KHQR-style payload builder used by the mock payment provider.
 */
const qrcode = require('../lib/qrcode.js');

/** Return an SVG string for the given text. */
function qrSvg(text, { margin = 2, moduleSize = 8, dark = '#111827', light = '#ffffff' } = {}) {
  const qr = qrcode(0, 'M');
  qr.addData(String(text));
  qr.make();
  const n = qr.getModuleCount();
  const size = (n + margin * 2) * moduleSize;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) {
        const x = (c + margin) * moduleSize;
        const y = (r + margin) * moduleSize;
        d += `M${x} ${y}h${moduleSize}v${moduleSize}h-${moduleSize}z`;
      }
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" shape-rendering="crispEdges">` +
    `<rect width="${size}" height="${size}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
}

// ── EMVCo TLV helpers ───────────────────────────────────────
function tlv(tag, value) {
  const v = String(value);
  return `${tag}${String(v.length).padStart(2, '0')}${v}`;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) */
function crc16(str) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Build a dynamic KHQR-shaped payload (USD) for the demo payment screen.
 * This is a valid EMVCo TLV string with a KHQR account (tag 29) and CRC,
 * so any QR scanner can read it. It is NOT connected to a real bank account
 * unless you point a real KHQR-issuing provider at it.
 */
function khqrPayload({ account, merchantName, amountCents, currency = 'USD', billNumber = '', city = 'Phnom Penh' }) {
  const amount = (Math.round(amountCents) / 100).toFixed(2);
  let s = '';
  s += tlv('00', '01');                       // payload format indicator
  s += tlv('01', '12');                       // dynamic QR
  s += tlv('29', tlv('00', account));         // individual merchant account (Bakong account)
  s += tlv('52', '5999');                     // merchant category code
  s += tlv('53', currency === 'KHR' ? '116' : '840');
  s += tlv('54', amount);
  s += tlv('58', 'KH');
  s += tlv('59', String(merchantName || 'SHOP').slice(0, 25).toUpperCase());
  s += tlv('60', city.slice(0, 15));
  if (billNumber) s += tlv('62', tlv('01', String(billNumber).slice(0, 25)));
  s += '6304';
  s += crc16(s);
  return s;
}

module.exports = { qrSvg, khqrPayload, crc16 };
