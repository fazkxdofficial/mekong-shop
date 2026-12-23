'use strict';
/**
 * ABA PayWay adapter (Cambodia) — https://developer.payway.com.kh
 *
 * Uses PayWay's "ABA QR API":
 *   POST {base}/api/payment-gateway/v1/payments/generate-qr
 * and "Check transaction":
 *   POST {base}/api/payment-gateway/v1/payments/check-transaction-2
 *
 * Signature scheme (per PayWay docs, checked 2026-12):
 *   hash = base64( HMAC_SHA512( concatenated fields, PAYWAY_API_KEY ) )
 * generate-qr field order:
 *   req_time, merchant_id, tran_id, amount, items, first_name, last_name, email,
 *   phone, purchase_type, payment_option, callback_url, return_deeplink, currency,
 *   custom_fields, return_params, payout, lifetime, qr_image_template,
 *   credit_narration, debit_narration, implode(",", extra_response_fields)
 * check-transaction-2:
 *   req_time, merchant_id, tran_id
 *
 * IMPORTANT: Response field names differ slightly between PayWay products and
 * versions. The parser below accepts the common variants; verify against the
 * sandbox (https://checkout-sandbox.payway.com.kh) before going live.
 */
const env = require('../env');
const { hmacSha512Base64, paywayTime } = require('../util');

function requireConfig() {
  if (!env.PAYWAY_MERCHANT_ID || !env.PAYWAY_API_KEY) {
    throw new Error('PayWay is not configured (set PAYWAY_MERCHANT_ID and PAYWAY_API_KEY, or use PAYMENT_PROVIDER=mock)');
  }
}

function signature(fields, apiKey) {
  return hmacSha512Base64(fields.map((v) => (v == null ? '' : String(v))).join(''), apiKey);
}

async function postJson(path, body, timeoutMs = 15000) {
  const res = await fetch(env.PAYWAY_BASE_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON error page */ }
  if (!json) throw new Error(`PayWay ${path} returned HTTP ${res.status}`);
  return { status: res.status, json };
}

function paywayError(json) {
  const code = json?.status?.code ?? json?.status?.statusCode ?? json?.code;
  const msg = json?.status?.message ?? json?.message ?? json?.error ?? 'PayWay request failed';
  return new Error(`PayWay error ${code ?? ''}: ${msg}`.trim());
}

function isApprovedStatus(code, message) {
  const c = String(code ?? '').toUpperCase();
  const m = String(message ?? '').toUpperCase();
  return c === '00' || c === '0' || c === 'APPROVED' || m === 'SUCCESS' || m === 'APPROVED' || m === 'PAID';
}

module.exports = {
  name: 'payway',
  isMock: false,

  /**
   * Ask PayWay for a dynamic KHQR for this order.
   * Returns { qr_payload, qr_image, deep, tran_id }.
   */
  async createPayment(order) {
    requireConfig();
    const req_time = paywayTime(new Date(), env.PAYWAY_TZ_OFFSET_MIN);
    const amount = (order.amount_cents / 100).toFixed(2);
    const currency = 'USD';
    const purchase_type = 'purchase';
    const payment_option = 'abapay_khqr';
    const lifetime = Math.max(3, Math.ceil((new Date(order.expires_at).getTime() - Date.now()) / 60000));
    const qr_image_template = env.PAYWAY_QR_TEMPLATE;
    const items = Buffer.from(JSON.stringify([{ name: `Order ${order.token}`, quantity: 1, price: Number(amount) }])).toString('base64');
    const callback_url = env.PUBLIC_URL ? Buffer.from(`${env.PUBLIC_URL}/api/payway/callback`).toString('base64') : '';
    const extra_response_fields = ['checkout_qr_url'];

    const b4hash = [
      req_time, env.PAYWAY_MERCHANT_ID, order.token, amount, items,
      '', '', '', '',            // first_name, last_name, email, phone
      purchase_type, payment_option, callback_url, '', currency,
      '', '', '',                // custom_fields, return_params, payout
      lifetime, qr_image_template, '', '', // credit_narration, debit_narration
      extra_response_fields.join(','),
    ];
    const body = {
      req_time,
      merchant_id: env.PAYWAY_MERCHANT_ID,
      tran_id: order.token,      // <= 20 chars — our tokens are 16
      amount: Number(amount),
      currency,
      purchase_type,
      payment_option,
      items,
      lifetime,
      qr_image_template,
      extra_response_fields,
      hash: signature(b4hash, env.PAYWAY_API_KEY),
    };
    if (callback_url) body.callback_url = callback_url;

    const { json } = await postJson('/api/payment-gateway/v1/payments/generate-qr', body);
    const okCode = json?.status?.code;
    // The QR API returns fields at the top level ({ qrString, qrImage, status }); older
    // products wrap them in `data`. Accept both shapes.
    const data = (json && typeof json.data === 'object' && json.data) || json || {};
    const qr_payload = data.qr_string || data.qrString || data.qr_code || data.qr || data.khqr_string || null;
    let qr_image = data.qr_image || data.qrImage || data.checkout_qr_url || data.qr_url || null;
    const deep = data.abapay_deeplink || data.checkout_qr_url || data.abapay_app_deeplink || null;

    if (!qr_payload && !qr_image) {
      throw paywayError(json);
    }
    // Data URL / URL handling: our /api/qr/:token.svg route renders qr_payload when qr_image is absent.
    if (qr_image && !/^(https?:|data:)/.test(String(qr_image))) qr_image = null;

    return {
      qr_payload,
      qr_image,
      deep,
      // The docs mention status.code "00" for success; keep the raw code for logs.
      tran_id: data.tran_id || order.token,
      code: okCode,
    };
  },

  /** Ask PayWay whether tran_id has been paid. */
  async checkPayment(order) {
    requireConfig();
    const req_time = paywayTime(new Date(), env.PAYWAY_TZ_OFFSET_MIN);
    const b4hash = [req_time, env.PAYWAY_MERCHANT_ID, order.token];
    const body = {
      req_time,
      merchant_id: env.PAYWAY_MERCHANT_ID,
      tran_id: order.token,
      hash: signature(b4hash, env.PAYWAY_API_KEY),
    };
    const { json } = await postJson('/api/payment-gateway/v1/payments/check-transaction-2', body);
    const topCode = json?.status?.code;
    const topMsg = json?.status?.message;
    // check-transaction-2 nests the payment under `data`:
    //   { status: { code: "00", message: "Success!" }, data: { payment_status: "APPROVED", payment_status_code: 0, ... } }
    const d = Array.isArray(json?.data) ? (json.data[0] || {}) : (json?.data || json || {});
    const payStatus = d.payment_status || d.status || d.transaction_status || '';
    const payCode = d.payment_status_code;
    const paid = isApprovedStatus(topCode, topMsg) && (
      isApprovedStatus(d.code, payStatus) ||
      String(payStatus).toUpperCase() === 'APPROVED' ||
      String(payStatus).toUpperCase() === 'PAID' ||
      (payCode !== undefined && payCode !== null && Number(payCode) === 0 && String(payStatus).toUpperCase() !== 'PRE-AUTH')
    );
    return { paid, ref: d.tran_id || d.apv || d.transaction_id || null };
  },

  /**
   * Close an unpaid QR (optional; called when a customer cancels).
   * Endpoint: POST /api/payment-gateway/v1/payments/close-transaction
   * Field order for hash: req_time, merchant_id, tran_id.
   */
  async closePayment(order) {
    if (!env.PAYWAY_MERCHANT_ID || !env.PAYWAY_API_KEY) return;
    try {
      const req_time = paywayTime(new Date(), env.PAYWAY_TZ_OFFSET_MIN);
      const body = {
        req_time,
        merchant_id: env.PAYWAY_MERCHANT_ID,
        tran_id: order.token,
        hash: signature([req_time, env.PAYWAY_MERCHANT_ID, order.token], env.PAYWAY_API_KEY),
      };
      await postJson('/api/payment-gateway/v1/payments/close-transaction', body, 8000);
    } catch { /* best effort — expiry will also invalidate the QR */ }
  },
};
