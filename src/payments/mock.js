'use strict';
/**
 * Mock payment provider — demo mode.
 * Creates a real-looking dynamic KHQR payload (EMVCo TLV + CRC) that the
 * storefront renders as a QR image. No money moves. An order becomes "paid"
 * only when someone calls POST /api/order/simulate-pay/:token (the
 * "Simulate payment" button in the UI, only available with this provider)
 * or the admin marks it paid.
 */
const env = require('../env');
const { khqrPayload } = require('../qr');

module.exports = {
  name: 'mock',
  isMock: true,

  async createPayment(order) {
    return {
      qr_payload: khqrPayload({
        account: env.MOCK_BAKONG_ACCOUNT,
        merchantName: env.MOCK_MERCHANT_NAME,
        amountCents: order.amount_cents,
        billNumber: order.token,
      }),
      qr_image: null,
      deep: null,
    };
  },

  // The mock never confirms payment by itself; see simulate-pay endpoint.
  async checkPayment() {
    return { paid: false };
  },

  async closePayment() { /* nothing to close */ },
};
