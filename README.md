# Mekong Shop — Robux & Game Top-Up Storefront

A complete, self-contained game top-up & Robux storefront built for the Cambodian market: **ABA KHQR** payments, **Khmer / English** UI, order tracking, live support chat, and an admin panel — with the backend, API, database and provider adapters included.

It runs on **plain Node.js with zero npm dependencies** (`node:http` + built-in `node:sqlite`). Run `npm start` and you have a working shop in demo mode; switch two environment variables and plug in real providers when you are ready to go live.

---

## 1. What this is

**A full storefront + backend.** The shop sells Robux, game currencies (Mobile Legends, Free Fire, Rules of Survival) and gift cards / licence keys, takes payment by KHQR, tracks orders, chats with customers, and lets the owner manage everything from `/admin`.

**API-first.** Everything the storefront does goes through the same-origin JSON REST API documented in [§9](#9-api-reference): `{ok:true,...}` on success, `{ok:false,error:"code"}` on failure. You can point a mobile app, a Telegram bot or another frontend at it, or replace the bundled storefront entirely.

**Demo mode works out of the box.** See [§6 Quick start](#6-quick-start): a fake KHQR payload rendered as a QR image, a "Simulate payment" button and instant simulated delivery. No real money moves until you configure a real payment provider ([§11](#11-real-payment-apis-cambodia)) and top-up provider ([§12](#12-real-game-top-up--robux-apis)).

**Ready for real providers.** Payment and fulfilment sit behind small adapter interfaces (`src/payments/`, `src/topup/`). An ABA PayWay adapter and Farameng / Topix.one top-up adapters are included; adding another provider is one file plus two lines of registration ([§13](#13-adding-a-provider)).

### Where do I get real APIs to sell/top-up games?

Two separate integrations are needed:

1. **Collect money (Cambodia):** ABA PayWay QR API (adapter included), Bakong KHQR Open API from the National Bank of Cambodia (own merchant account), or another Cambodian bank/PSP. → [§11](#11-real-payment-apis-cambodia)
2. **Deliver the product:** official publisher/reseller programs (Smile.One, UniPin, …), regional aggregators (Farameng, Topix.one, Digiflazz, Apigames, Coda), or your own **gift-card / key inventory** for Robux and licences. → [§12](#12-real-game-top-up--robux-apis)

Roblox has **no official API to send Robux to an arbitrary username** — anyone claiming otherwise is a grey-market reseller. The safe route for Robux is selling gift-card codes from stock, which this shop already supports (`/gift`).

---

## 2. Features

**Storefront** (served at `/`)

- Khmer (default) and English UI, dark (default) and light theme — persisted in `localStorage`.
- **Robux page** (`/robux`): username lookup, fixed packs, custom amount quote, cart keyed by username (re-adding the same username replaces the amount, max 5 usernames per order), quantity-aware stock, sale banner with countdown.
- **Game top-ups** (`/mlbb`, `/ros`, `/freefire`): player ID + zone lookup, packs with prices/stock, quantity selector, reorder/cancel/pay-again from the order page.
- **Gift cards & keys** (`/gift`, `/keys`): products served from local inventory; codes revealed after payment with copy button.
- **Order page** (`/order/:token`): KHQR image, countdown, polling for status, "Simulate payment" in demo mode, cancel while unpaid, feedback form, reorder / buy again.
- **Track page** (`/check`): finds recent Robux orders by username + amount (stored locally too).
- **Support chat** widget: creates a thread, polls for replies, sends an auto-acknowledgement on the first message, lets the customer rate the conversation.
- Reviews on the home page, sale bar, stock display, Telegram links from config.

**Admin panel** (`/admin`)

- Token login (`ADMIN_TOKEN`), tabs: **Orders** (filter by status, mark paid manually, resolve stuck `processing` orders as delivered/failed), **Chats** (list threads, read, reply), **Reviews** (add / hide / delete), **Feedback**, **Keys** (inventory per product, bulk-add codes, see which order used a code), **Settings** (Robux packs & prices, custom rate, stock, pre-order mode, payment window, timed sale %).
- Auto-refresh, safe rendering (all user-supplied text escaped).

**Backend**

- REST API (public + admin), SQLite persistence via `node:sqlite`, WAL mode.
- Order state machine with guarded transitions, server-side pricing, stock decrement on delivery, single-use key codes inside a transaction.
- Payment adapter interface: `mock` (demo) and `payway` (ABA PayWay QR API: `generate-qr`, `check-transaction-2`, `close-transaction`, callback).
- Top-up adapter interface: `mock`, `farameng`, `topix`.
- Optional Telegram notifications on new order / paid / delivered / failed.
- Security headers + CSP, rate limits, request body caps, static path traversal guard.
- 30-second sweeper that expires unpaid orders; processing orders resume on restart.

---

## 3. Architecture

```
                     ┌──────────────────────────────────────────────────┐
 Browser             │  Node.js process (server.js)                     │
 ┌───────────────┐   │                                                  │
 │ public/       │   │  server.js ── static files + SPA fallback        │
 │ index.html    │◄──┤      │                                           │
 │ app.js / css  │   │      ├── /api/*  → src/api.js  (router)          │
 │ admin.html/js │   │      │      ├── src/catalog.js   pricing, lookup  │
 └──────┬────────┘   │      │      ├── src/orders.js    state machine   │
        │ fetch JSON │      │      ├── src/chat.js      support chat    │
        ▼            │      │      └── src/db.js        SQLite (node:sqlite)
 ┌────────────────┐  │      │                                           │
 │ /api/*         │──┼──────┘                                           │
 └────────────────┘  │                                                  │
                     │  src/payments/         src/topup/                │
                     │   mock | payway         mock | farameng | topix  │
                     └──────┬──────────────────────────┬────────────────┘
                            │ HTTPS                    │ HTTPS
                   ┌────────▼────────┐        ┌────────▼──────────────┐
                   │ ABA PayWay /    │        │ Smile.One / Garena /  │
                   │ Bakong / PSP    │        │ UniPin via aggregator │
                   └─────────────────┘        └───────────────────────┘
```

**Tech stack:** Node.js ≥ 22.5 (tested on 26.x), CommonJS, `node:http`, `node:sqlite`, `node:crypto`, global `fetch`. Frontend is vanilla JS/CSS (no build step, no framework). A vendored QR encoder lives in `lib/qrcode.js` (server, SVG) and `public/vendor/qrcode.js` (browser, for sharing/QR display if needed). No npm install, no bundler, no external CDN except Google Fonts (allowed by the CSP).

---

## 4. Project layout

```
mekong-shop/
├── server.js                  entry point: HTTP server, static files, SPA routes, sweeper
├── package.json               scripts only — no dependencies
├── .env.example               every environment variable, with defaults
├── .gitignore
├── README.md
├── lib/
│   └── qrcode.js              QR encoder → SVG (used by /api/qr/:token.svg)
├── public/
│   ├── index.html             storefront shell
│   ├── app.js                 SPA router, i18n (km/en), pages, chat widget
│   ├── app.css                dark/light theme, responsive layout
│   ├── admin.html / admin.js  admin panel
│   └── vendor/qrcode.js       browser QR helper
├── scripts/
│   ├── smoke-test.js          end-to-end API test (npm test)
│   └── reset-db.js            delete data/shop.db (npm run reset-db)
├── src/
│   ├── env.js                 .env loader + typed config
│   ├── util.js                tokens, HMAC, rate limit, JSON body, Telegram
│   ├── db.js                  schema + demo seed (packs, games, keys, reviews)
│   ├── qr.js                  mock KHQR payload builder (EMVCo TLV + CRC)
│   ├── catalog.js             pricing, sale, game/key catalogue, lookups
│   ├── orders.js              order lifecycle, fulfilment, tracking, stats
│   ├── chat.js                chat threads, messages, admin replies
│   ├── api.js                 route table + handlers
│   ├── payments/
│   │   ├── index.js           provider selection (PAYMENT_PROVIDER)
│   │   ├── mock.js            demo KHQR payload
│   │   └── payway.js          ABA PayWay adapter
│   └── topup/
│       ├── index.js           provider selection (TOPUP_PROVIDER)
│       ├── mock.js            instant simulated delivery
│       ├── farameng.js        Farameng aggregator adapter
│       └── topix.js           Topix.one reseller adapter
└── data/                      SQLite database created at first start (gitignored)
```

---

## 5. Requirements

- **Node.js 22.5 or newer** (needed for `node:sqlite`; tested on Node 26.15.1). Node 22.x prints an `ExperimentalWarning` for SQLite on startup — harmless.
- Nothing else. No `npm install` step.

Check your version:

```bash
node --version   # v22.5.0 or newer
```

---

## 6. Quick start

```bash
cd mekong-shop

# optional: create your own config (defaults work without it)
cp .env.example .env

npm start
# or: node server.js
```

Open:

| URL | What |
|---|---|
| http://localhost:3000/ | Storefront (Khmer by default; language toggle top-right) |
| http://localhost:3000/admin | Admin panel — token defaults to `change-me-admin-token` |
| http://localhost:3000/robux | Robux top-up |
| http://localhost:3000/gift | Gift cards |
| http://localhost:3000/keys | Licence keys |
| http://localhost:3000/mlbb · /ros · /freefire | Game top-ups |
| http://localhost:3000/check | Track order |

**Demo flow (default `PAYMENT_PROVIDER=mock`, `TOPUP_PROVIDER=mock`):**

1. Pick a Robux pack, a game pack or a gift card, enter a username/player ID, click buy.
2. The order page shows a QR (a real EMVCo-shaped payload rendered as SVG) and a **"Simulate payment"** button.
3. Click it → payment marked paid → fulfilment runs (`MOCK_TOPUP_DELAY_MS`, default 1.5 s) → order becomes `delivered`.
4. For gift cards / keys, the real demo codes from `keys_inventory` appear with a copy button.
5. Open `/admin` → Orders / Chats / Reviews / Feedback / Keys / Settings.

Other commands:

```bash
npm test           # end-to-end API test: 57 checks, spawns its own server + temp DB
npm run dev        # auto-restart on file changes (node --watch)
npm run reset-db   # delete data/shop.db → fresh demo data on next start
```

> Demo mode is **not** a payment system. The mock QR is not payable by any bank app and `/api/order/simulate-pay/:token` only works while `PAYMENT_PROVIDER=mock`.

---

## 7. Configuration

All configuration is environment variables (loaded from `.env` if present; real environment variables take precedence). Copy `.env.example` to `.env`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `HOST` | `0.0.0.0` | Bind address. Use `127.0.0.1` behind Nginx |
| `PUBLIC_URL` | *(empty)* | Public origin, e.g. `https://shop.example.com`. Used for PayWay callback URL and console output |
| `DB_FILE` | `./data/shop.db` | SQLite file (relative to project root; `:memory:` for ephemeral) |
| `SHOP_NAME` | `Mekong Shop` | Display name |
| `SUPPORT_USERNAME` | `mekong_support` | Telegram support handle shown in UI/chat |
| `GROUP_URL` | `https://t.me/mekongshop` | Telegram group/channel link |
| `BOT_USERNAME` | `mekongshopbot` | Telegram bot username shown in UI |
| `ADMIN_TOKEN` | `change-me-admin-token` | **Change in production.** Sent as `X-Admin-Token` for admin APIs and used for `/admin` login |
| `PAYMENT_PROVIDER` | `mock` | `mock` or `payway` |
| `MOCK_BAKONG_ACCOUNT` | `mekongdemo@devb` | Mock QR payee account (Bakong-style) |
| `MOCK_MERCHANT_NAME` / `KHQR_PAYEE_NAME` | `MEKONG SHOP` | Mock QR merchant name |
| `PAYWAY_BASE_URL` | `https://checkout-sandbox.payway.com.kh` | PayWay API base. Production: `https://checkout.payway.com.kh` |
| `PAYWAY_MERCHANT_ID` | *(empty)* | PayWay merchant ID |
| `PAYWAY_API_KEY` | *(empty)* | PayWay API key (HMAC-SHA512 secret) |
| `PAYWAY_QR_TEMPLATE` | `template1` | PayWay `qr_image_template` value |
| `PAYWAY_TZ_OFFSET_MIN` | `0` | Offset applied to `req_time`. Current PayWay docs say UTC → `0`; older guides/sample code use Cambodia time → `420`. Change if the sandbox rejects the hash |
| `TOPUP_PROVIDER` | `mock` | `mock`, `farameng`, or `topix` |
| `MOCK_TOPUP_DELAY_MS` | `1500` | Simulated delivery delay in demo mode |
| `FARAMENG_BASE_URL` | `https://www.farameng.site` | Farameng API base |
| `FARAMENG_API_KEY` | *(empty)* | Farameng API key (`x-api-key`) |
| `FARAMENG_GAMES_JSON` | MLBB → smileone/ph/mobilelegends, Free Fire → garena/sg/freefire | Per-game mapping for Farameng (`provider`, `region`, `game`) |
| `TOPIX_BASE_URL` | `https://api.topix.one` | Topix.one API base (confirm in your Topix console) |
| `TOPIX_API_KEY` | *(empty)* | Topix.one API key |
| `TOPIX_GAMES_JSON` | mlbb / freefire / ros codes | Per-game mapping for Topix (`game`, `server_field`) |
| `ROBLOX_LOOKUP` | `mock` | `mock` = deterministic offline names; `live` = public `users.roblox.com` + avatar thumbnail, falls back to mock on network error |
| `TELEGRAM_BOT_TOKEN` | *(empty)* | Optional Telegram bot token for order notifications |
| `TELEGRAM_CHAT_ID` | *(empty)* | Optional Telegram chat ID that receives notifications |

Game packs also carry a **`provider_ref`** column (seeded with values like `mlbb-86`, `ff-310`) — that is where you put the supplier's SKU / product code / denomination code for real fulfilment.

---

## 8. How it works

### 8.1 Order lifecycle

```
                 create order
                      │
                      ▼
             ┌─────────────────┐   pay_seconds elapse    ┌─────────┐
             │ pending_payment │ ──────────────────────► │ expired │
             └────────┬────────┘                         └─────────┘
                      │ customer cancels
                      ├───────────────────────────────► ┌───────────┐
                      │                                 │ cancelled │
                      │ paid (provider check,           └───────────┘
                      │ callback, simulate-pay, or
                      │ admin "mark paid")
                      ▼
             ┌─────────────────┐
             │   processing    │
             └───┬─────────┬───┘
        delivered│         │failed
                 ▼         ▼
          ┌───────────┐ ┌────────┐
          │ delivered │ │ failed │
          └───────────┘ └────────┘
```

- **`pay_seconds`** (admin setting, default 900 s) sets `expires_at`. A sweeper every 30 s expires stale unpaid orders and calls the provider's `closePayment` (best effort).
- **Payment confirmation** for non-mock providers happens in `refreshOrder()` when the frontend polls `GET /api/order/status/:token` (throttled to once per 2.5 s per order): it calls `paymentProvider.checkPayment(row)` and, if paid, moves the order to `processing` and starts fulfilment. The PayWay callback (`POST /api/payway/callback`) is only a fast-path nudge — the status poll is the source of truth.
- **Fulfilment**:
  - `kind === 'key'` (gift cards and licence keys): allocated from `keys_inventory` inside a SQLite transaction; each code is marked `used_by_order` once. Out of stock → `failed` with `error: 'out_of_stock'`.
  - Everything else: `topupProvider.fulfil(row, items)`. A return of `{status:'processing'}` leaves the order in `processing`; for `farameng`/`topix` the poll calls `topupProvider.check(row)` (throttled 8 s) to advance it. Network timeouts are treated as `processing`, never as failure, because the supplier may have accepted the order.
  - On `delivered`: stock counters decrement (Robux `stock` in settings, `game_packs.stock`).
- **Admin rescue**: `/admin` → Orders → **Mark paid** (for orders paid outside the flow) or **Resolve** a `processing` order as delivered/failed.
- **Restart behaviour**: `resumeProcessing()` re-runs mock fulfilment for orders left in `processing`; real-provider orders continue to be checked by polling when someone opens the order page.

### 8.2 Pricing (all server-side)

- All money is integer **USD cents**.
- Robux fixed packs: `prices: [{robux, price(cents), available}]` in the `robux` setting. Custom amounts use `per100` cents per 100 Robux, bounded by `custom_min`..`custom_max`.
- A timed sale (`sale: {pct, ends_at}`) applies to **both** packs and the custom rate; `GET /api/config` exposes discounted `price`/`price_cents` plus `was`/`per100_was`, and the public `sale` object carries `{pct, ends_at, left}`.
- The client never sends prices. `POST /api/order`, `/api/games/order`, `/api/keys/order` only accept product identifiers/quantities and recompute the total on the server.
- Stock: `robux.stock` (`null` = unlimited), `game_packs.stock` (`null` = unlimited), key stock = count of unused codes. `in_stock: false` + `preorder: true` keeps selling; both false → `out_of_stock`.

### 8.3 Payment adapter interface

`src/payments/index.js` selects the provider by `PAYMENT_PROVIDER`. An adapter is an object:

```js
module.exports = {
  name: 'myprovider',
  isMock: false,
  // Create a QR / payment intent for a new order. Return at least one of qr_payload / qr_image.
  async createPayment(order) {
    // order: { token, amount_cents, expires_at, ... }
    return { qr_payload: '...', qr_image: 'https://... or data:...', deep: 'https://...' };
  },
  // Return { paid: boolean, ref: 'provider transaction id or null' }.
  async checkPayment(order) { return { paid: false, ref: null }; },
  // Best effort: invalidate an unpaid QR when the customer cancels or the order expires.
  async closePayment(order) {},
};
```

- `qr_payload` is rendered as an SVG by `GET /api/qr/:token.svg` when `qr_image` is absent. If `qr_image` is an `https:` URL or `data:` URI it is used directly as `<img src>`.
- `tran_id` sent to the provider is the order token (16 URL-safe characters, within PayWay's 20-char limit).

### 8.4 Top-up adapter interface

`src/topup/index.js` selects by `TOPUP_PROVIDER`. An adapter is:

```js
module.exports = {
  name: 'myprovider',
  // Validate a player ID before ordering. Return { ok:true, nickname } or { ok:false, error }.
  async lookupPlayer({ game, gameDef, userId, zone }) { /* ... */ },
  // Fulfil a paid order. Return { status: 'delivered'|'failed'|'processing', ref?, error? }.
  async fulfil(order, items) { /* items[0]: { game_code, username, zone, qty, provider_ref, ... } */ },
  // Optional: poll a processing order. Return { status, ref? } or null.
  async check(order) { return null; },
};
```

### 8.5 Mock KHQR

`src/qr.js` builds an EMVCo-style TLV payload with CRC16 (payee account, merchant name, amount, bill number = order token). It looks like a KHQR string and is used only for the demo; it is not registered with Bakong and cannot be paid. Real KHQR strings come from your PSP (PayWay `qrString`) or from the Bakong KHQR SDK with your own registered merchant account.

---

## 9. API reference

Base URL: same origin as the site (`http://localhost:3000` in dev). All request/response bodies are JSON (`Content-Type: application/json`) unless noted.

**Conventions**

- Success: HTTP 200 with `{ "ok": true, ... }`.
- Failure: `{ "ok": false, "error": "<code>" }`. Transport/validation errors use 4xx/5xx (`400 bad_json`, `401 unauthorized`, `404 not_found`, `405 method_not_allowed`, `429 rate_limited`, `500 server_error`). Domain errors such as lookup failures return **HTTP 200** with `{ "ok": false, "error": "not_found" }`.
- Order-scoped routes use the order **token** (16 chars, unguessable), which is also the capability to view/cancel that order. There are no user accounts.
- Admin routes require header `X-Admin-Token: <ADMIN_TOKEN>`.

### 9.1 Public endpoints

#### Health & config

```http
GET /api/health
→ { "ok": true, "now": "2026-12-23T10:00:00.000Z", "payment_provider": "mock", "topup_provider": "mock" }
```

```http
GET /api/config
→ {
    "ok": true,
    "prices": [
      { "robux": 50, "price": 0.50, "price_cents": 50, "was": null, "available": true },
      { "robux": 100, "price": 1.00, "price_cents": 100, "was": null, "available": true }
    ],
    "custom_min": 10, "custom_max": 5000,
    "per100": 1, "per100_cents": 100, "per100_was": null,
    "stock": null, "in_stock": true, "preorder": false,
    "pay_seconds": 900,
    "payment_methods": ["aba"], "default_payment_method": "aba",
    "support": "mekong_support", "group": "https://t.me/mekongshop", "bot": "mekongshopbot", "admin": "",
    "sale": null,            // or { "pct": 20, "ends_at": "ISO", "left": 3540 }
    "demo": true, "payment_provider": "mock", "topup_provider": "mock"
  }
```

```http
GET /api/reviews
→ { "ok": true, "items": [ { "name": "Sokha", "text": "...", "rating": 5, "at": "ISO" } ] }
```

#### Robux

```http
POST /api/lookup          { "username": "RobloxUser123" }
→ { "ok": true, "name": "RobloxUser123", "display": "CoolGamer42", "id": 123456789,
    "avatar": null, "discount": null, "limit_until": 0, "mock": true }
→ { "ok": false, "error": "bad_user" }       // invalid username
→ { "ok": false, "error": "not_found" }      // live lookup, no such user
```
Rate limit: 60/min per IP. Username rules: `^[A-Za-z0-9_]{3,20}$` (a leading `@` is stripped).

```http
POST /api/order
{ "items": [ { "username": "RobloxUser123", "robux": 100 }, { "username": "OtherUser", "robux": 250 } ],
  "payment_method": "aba" }
→ { "ok": true, "token": "aBcD1234EfGh5678", "order": { ...Order } }
```
- 1–5 items, no duplicate usernames (case-insensitive), Robux amounts between `custom_min` and `custom_max`.
- Errors: `bad_items`, `bad_user`, `dup`, `bad_amount`, `unavailable`, `out_of_stock`, `payment_unavailable` (502).
- Rate limit: 20/min per IP.

```http
GET  /api/order/status/:token        → { "ok": true, "order": { ...Order } }   | 404 not_found
POST /api/order/cancel/:token        → { "ok": true, "cancelled": true, "order": {...} }
                                     → { "ok": false, "error": "not_cancellable", "cancelled": false, "paid": true, "order": {...} }
POST /api/order/simulate-pay/:token  → { "ok": true, "order": {...} }          // only when PAYMENT_PROVIDER=mock
                                     → { "ok": false, "error": "demo_disabled" } (403)
                                     → { "ok": false, "error": "order_expired", "order": {...} }
GET  /api/qr/:token.svg              → image/svg+xml (the order's qr_payload; 404 text "No QR" if none)
```
Aliases: `GET /api/order/qr/:token.svg`, `GET /api/games/qr/:token.svg`, `GET /api/keys/qr/:token.svg`.

**Order object** (returned everywhere as `order`):

```json
{
  "token": "aBcD1234EfGh5678",
  "kind": "robux",                 // "robux" | "mlbb" | "ros" | "freefire" | "key"
  "key_kind": null,                // "key" | "gift" for key orders
  "reorder": { "kind": "robux", "items": [ { "username": "RobloxUser123", "robux": 100 } ] },
  "st": "pending_payment",         // same as status
  "status": "pending_payment",     // pending_payment | processing | delivered | failed | cancelled | expired
  "amount_cents": 100,
  "price": 1,
  "payment_method": "aba",
  "payment_provider": "mock",
  "qr_url": "/api/qr/aBcD1234EfGh5678.svg",
  "qr_payload": "000201010212...",
  "deep": null,
  "demo": true,
  "pay_seconds": 900,
  "expires_at": "2026-12-23T10:15:00.000Z",
  "seconds_left": 898,
  "items": [
    { "name": "100 R$", "game_code": null, "username": "RobloxUser123", "zone": null,
      "qty": 1, "robux": 100, "price": 1, "price_cents": 100, "code": null }
  ],
  "codes": [],
  "error": null,
  "feedback": null,
  "created_at": "2026-12-23T10:00:00.000Z",
  "paid_at": null,
  "delivered_at": null,
  "provider_ref": null
}
```
`reorder` for game orders: `{kind:'game', game, pack_id, user_id, zone, qty}`; for key orders: `{kind:'key', product_id, qty, username}`. `codes` lists delivered codes (gift cards / keys). `feedback` becomes `{text, at}` after feedback is submitted.

```http
POST /api/track          { "username": "RobloxUser123", "robux": 100 }
→ { "ok": true, "orders": [ { "token": "...", "kind": "robux", "st": "delivered", "status": "delivered",
                              "username": "RobloxUser123", "robux": 100, "created_at": "ISO" } ] }
```
Rate limit: 30/min per IP. Returns up to 10 most recent Robux orders matching username (case-insensitive) and amount.

```http
POST /api/feedback/:token    { "text": "Fast delivery!", "show": true }
→ { "ok": true }
```
Errors: `not_found`, `bad_feedback` (2–500 chars), `feedback_already` (409).

#### Game top-ups

```http
GET /api/games/config
→ { "ok": true, "games": [ {
      "code": "mlbb", "name": "Mobile Legends", "currency": "Diamonds", "needs_zone": true,
      "color": "#123a5c", "emoji": "💎",
      "packs": [ { "id": 1, "name": "86 Diamonds", "amount": 86, "price": 1.45, "price_cents": 145,
                   "stock": null, "available": true, "provider_ref": "mlbb-86" } ]
    } ] }
```

```http
POST /api/games/lookup    { "game": "mlbb", "user_id": "123456789", "zone": "2214" }
→ { "ok": true, "game": "mlbb", "user_id": "123456789", "zone": "2214",
    "nickname": "ProHunter42", "local_name": null, "note": "Demo lookup" }
→ { "ok": false, "error": "bad_game" | "bad_id" | "bad_zone" | "not_found" | "unsupported_game" | "provider_unreachable" }
```

```http
POST /api/games/order
{ "game": "mlbb", "pack_id": 1, "user_id": "123456789", "zone": "2214", "qty": 1, "payment_method": "aba" }
→ { "ok": true, "token": "...", "order": { ...Order } }
```
`qty` is clamped to 1–10 and to available pack stock. The server re-runs the player lookup before creating the order. Errors: `bad_game`, `bad_pack`, `out_of_stock` (409), `bad_id`, `bad_zone`, `not_found`, `provider_unreachable`, `payment_unavailable`.

Seeded games: `mlbb` (needs zone), `ros`, `freefire`. Status/cancel/QR use the generic routes (`/api/games/status/:token`, `/api/games/cancel/:token`, `/api/games/qr/:token.svg`).

#### Keys & gift cards

```http
GET /api/keys/config
→ { "ok": true,
    "products": [ { "id": 3, "kind": "key", "name": "Windows 11 Pro Key", "badge": "Retail", "descr": "...",
                    "price": 14.9, "price_cents": 1490, "stock": 3, "available": true,
                    "features": ["Lifetime licence", "1 PC", "Email support"] } ],
    "gifts":    [ { "id": 1, "kind": "gift", "name": "Roblox Gift Card $5", "badge": "5 USD", ... } ] }
```

```http
POST /api/keys/order    { "product_id": 1, "qty": 1, "username": "RobloxUser123", "payment_method": "aba" }
→ { "ok": true, "token": "...", "order": { ...Order } }
```
`qty` clamped to 1–10 and available unused codes. `username` is optional and only stored for `kind: 'gift'`. Errors: `bad_product`, `out_of_stock` (409), `bad_user`, `payment_unavailable`.

Status/cancel/QR: `/api/keys/status/:token`, `/api/keys/cancel/:token`, `/api/keys/qr/:token.svg`. Delivered codes appear in `order.codes` and `order.items[].code`.

#### Support chat

The customer thread token is stored client-side and sent in the **`X-Chat`** header.

```http
GET  /api/chat/config
→ { "ok": true, "enabled": true, "greeting": "Hi! 👋 ...", "greeting_km": "សួស្តី! ...", "name": "Mekong Shop", "support": "mekong_support" }

POST /api/chat/thread    { "name": "Dara" }
→ { "ok": true, "token": "chatToken1234", "greeting": "Hi! 👋 ...", "greeting_km": "សួស្តី! ..." }

POST /api/chat/send      X-Chat: <thread token>    { "text": "Hello", "lang": "km" }
→ { "ok": true, "id": 12 }
```
The **first** customer message in a thread triggers one automatic acknowledgement (`sender: "bot"`), in Khmer when `lang === "km"`, otherwise English. Errors: `no_thread` (404), `empty` (400).

```http
GET  /api/chat/poll?after=<lastMessageId>    X-Chat: <thread token>
→ { "ok": true, "messages": [ { "id": 13, "from": "admin", "sender": "admin", "text": "Done ✅", "at": "ISO" } ] }

POST /api/chat/rate      X-Chat: <thread token>    { "r": 5, "note": "Fast support" }
→ { "ok": true }
```
`after` defaults to 0; returns up to 100 messages with `id > after`. `r` must be 1–5 (`bad_rating`).

#### PayWay callback (only meaningful with `PAYMENT_PROVIDER=payway`)

```http
POST /api/payway/callback
Content-Type: application/json  (or application/x-www-form-urlencoded)
{ "tran_id": "<order token>", "apv": "...", "status": "0", ... }
→ 200 text/plain "OK"
```
If `tran_id` matches a `pending_payment` PayWay order and status looks approved, the order is marked paid and fulfilment starts. **Do not treat this callback as final proof of payment** — the adapter's `checkPayment` (`check-transaction-2`) remains the source of truth on status polls. `GET /api/payway/callback` returns `OK` for health checks.

### 9.2 Admin API

Login first (the admin page stores the token in `localStorage` as `mekong.admin`):

```http
POST /api/admin/login    { "token": "<ADMIN_TOKEN>" }
→ { "ok": true }        // 401 { "ok": false, "error": "bad_token" } ; rate limit 10 per 5 min per IP
```
All other admin routes need `X-Admin-Token: <ADMIN_TOKEN>`; without it → `401 { "ok": false, "error": "unauthorized" }`.

| Method & path | Body | Returns |
|---|---|---|
| `GET /api/admin/overview` | — | `{ok, stats, provider:{payment,topup}, env:{shop,demo}}` |
| `GET /api/admin/orders?limit=100` | — | `{ok, orders:[Order,...]}` (max 500) |
| `POST /api/admin/orders/:token/mark-paid` | — | `{ok, order}` — marks a pending order paid (if not expired) and runs fulfilment |
| `POST /api/admin/orders/:token/resolve` | `{result:"delivered"\|"failed", note?}` | `{ok, order}` — resolves a `processing` order (409 `not_processing` otherwise) |
| `GET /api/admin/chats` | — | `{ok, threads:[{id,token,name,rating,note,created_at,last_at,last_text,msg_count}]}` |
| `GET /api/admin/chats/:token/messages` | — | `{ok, thread:{token,name,rating,note}, messages:[{id,from,sender,text,at}]}` |
| `POST /api/admin/chats/:token/reply` | `{text}` | `{ok, id}` |
| `GET /api/admin/reviews` | — | `{ok, items:[{id,name,text,rating,shown,at}]}` |
| `POST /api/admin/reviews` | `{name?, text, rating?, shown?}` | `{ok}` — `text` 2–500 chars, rating 1–5, shown default true |
| `DELETE /api/admin/reviews/:id` | — | `{ok}` |
| `GET /api/admin/feedback` | — | `{ok, items:[{id,token,text,at}]}` |
| `GET /api/admin/settings` | — | `{ok, robux, keys, games}` |
| `PUT /api/admin/settings` | any subset, see below | `{ok, robux}` |
| `GET /api/admin/keys` | — | `{ok, products:[{id,kind,name,price_cents,codes:[{id,code,used_by_order,used_at}]}]}` |
| `POST /api/admin/keys` | `{product_id, codes:"CODE1\nCODE2"}` | `{ok, added}` — max 200 codes, duplicates ignored |

**`PUT /api/admin/settings` body** (all fields optional):

| Field | Meaning / validation |
|---|---|
| `stock` | Integer ≥ 0, or `null`/`""` for unlimited |
| `in_stock` | Boolean |
| `preorder` | Boolean |
| `pay_seconds` | Integer 120–3600 |
| `per100` | Integer 1–100000 — **base** cents per 100 Robux; a sale is applied on top when pricing |
| `custom_min`, `custom_max` | Integers ≥ 1, `custom_max ≥ custom_min` |
| `prices` | Array of `{robux, price_cents, available?}` (max 24, positive integers) |
| `sale_pct` | `0` ends the sale; `1..50` starts a sale of that % for `sale_minutes` |
| `sale_minutes` | Duration of the new sale (1 min – 14 days, default 60) |

Example — start a 20% sale for 2 hours, raise the custom rate to 1.25 / 100 R$, cap stock at 25,000:

```bash
curl -X PUT http://localhost:3000/api/admin/settings \
  -H 'Content-Type: application/json' -H 'X-Admin-Token: change-me-admin-token' \
  -d '{"per100":125,"stock":25000,"sale_pct":20,"sale_minutes":120}'
```

**Stats object** (`/api/admin/overview`):

```json
{
  "by_status": { "delivered": { "count": 3, "cents": 700 }, "pending_payment": { "count": 1, "cents": 100 } },
  "delivered_count": 3, "delivered_cents": 700,
  "today_delivered_count": 3, "today_delivered_cents": 700,
  "orders_total": 4, "pending_payment": 1, "processing": 0, "failed": 0
}
```

### 9.3 Error codes

| Code | Where | Meaning |
|---|---|---|
| `bad_json` | any JSON route | Body was not valid JSON (400) |
| `rate_limited` | public routes, admin login | Too many requests (429) |
| `bad_user` | lookup, order, track, gift | Username fails `^[A-Za-z0-9_]{3,20}$` |
| `bad_amount` | Robux order, track | Not an integer / outside custom range |
| `bad_items` / `dup` | Robux order | Empty/too many items; duplicate username |
| `unavailable` | Robux order | Pack marked `available: false` |
| `out_of_stock` | all orders | Out of stock (409) |
| `not_found` | lookups, status, feedback | Unknown user/order |
| `order_expired` | simulate-pay, mark-paid | Payment window passed |
| `not_payable` | simulate-pay | Order is cancelled/expired/failed |
| `not_cancellable` | cancel | Order already paid/processing/delivered |
| `demo_disabled` | simulate-pay | Not running with the mock payment provider (403) |
| `payment_unavailable` | order creation | Payment provider threw (502) |
| `bad_game` / `bad_pack` / `bad_id` / `bad_zone` | game routes | Invalid catalogue/player input |
| `bad_product` | key order | Unknown product |
| `no_thread` / `empty` / `bad_rating` | chat | Missing thread, empty text, rating not 1–5 |
| `bad_feedback` / `feedback_already` | feedback | Text length / already submitted |
| `unauthorized` / `bad_token` | admin | Missing/wrong token |

### 9.4 Design notes

- **QR images are SVG.** `GET /api/qr/:token.svg` renders the order's `qr_payload` (aliases: `/api/order/qr/:token.svg`, `/api/games/qr/:token.svg`, `/api/keys/qr/:token.svg`). The `qr_url` field on every order already points at the correct URL; if the payment provider returns an `https:` or `data:` image instead, `qr_url` uses that.
- **Feedback body** is `{ "text": "...", "show": true }`.
- **Chat uses an explicit thread token** created by `POST /api/chat/thread` and sent in the `X-Chat` header — no cookies or sessions, so it works behind any proxy.
- **Not included:** chat image/voice attachments and a separate refund page. Chat is text-only; the order page offers cancel (while unpaid), reorder, buy-again and feedback.
- **Beyond the storefront:** `GET /api/health`, `POST /api/order/simulate-pay/:token` (demo mode only), `POST /api/payway/callback`, and the whole `/api/admin/*` API ([§9.2](#92-admin-api)).

---

## 10. Going live

### 10.1 Checklist

1. **Server:** any small VPS (1 vCPU / 1 GB RAM is plenty) with Node ≥ 22.5 and a domain pointing at it.
2. **Config:** copy `.env.example` → `.env` and set at minimum:
   ```dotenv
   NODE_ENV=production
   HOST=127.0.0.1
   PORT=3000
   PUBLIC_URL=https://shop.example.com
   ADMIN_TOKEN=<long random string, e.g. `openssl rand -hex 32`>
   PAYMENT_PROVIDER=payway
   PAYWAY_BASE_URL=https://checkout.payway.com.kh
   PAYWAY_MERCHANT_ID=...
   PAYWAY_API_KEY=...
   TOPUP_PROVIDER=farameng        # or topix
   FARAMENG_API_KEY=...
   ROBLOX_LOOKUP=live
   SHOP_NAME=...
   SUPPORT_USERNAME=...
   GROUP_URL=...
   ```
3. **TLS:** terminate HTTPS at Nginx/Caddy. PayWay callbacks and the admin token must not travel over plain HTTP.
4. **Bind to localhost** (`HOST=127.0.0.1`) so clients cannot bypass the proxy and spoof `X-Forwarded-For` (the rate limiter trusts the first IP in that header).
5. **Test in sandbox first:** `PAYMENT_PROVIDER=payway` with `PAYWAY_BASE_URL=https://checkout-sandbox.payway.com.kh` and sandbox credentials. Do a full order → scan/pay in ABA PAY or Bakong app → order becomes `delivered`.
6. **Backups:** back up `data/shop.db` (plus `-wal`/`-shm` when the server is running, or use `sqlite3 data/shop.db ".backup 'backup.db'"`).
7. **Monitor:** watch `/admin` → Orders for orders stuck in `processing`; resolve them manually if a supplier call timed out.

### 10.2 systemd unit

```ini
# /etc/systemd/system/mekong-shop.service
[Unit]
Description=Mekong Shop
After=network.target

[Service]
Type=simple
User=mekong
WorkingDirectory=/opt/mekong-shop
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now mekong-shop
sudo journalctl -u mekong-shop -f
```

### 10.3 Nginx reverse proxy

```nginx
server {
    listen 80;
    server_name shop.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then `sudo certbot --nginx -d shop.example.com` (or Caddy, which does TLS automatically). No WebSocket config is needed — chat and order status use polling. The app's CSP allows only same-origin scripts/connections and Google Fonts; if you add analytics or third-party widgets, edit `SECURITY_HEADERS` in `server.js`.

### 10.4 Docker (optional)

No Dockerfile is shipped, but it is trivial since there are no dependencies:

```dockerfile
FROM node:24-alpine
WORKDIR /app
COPY . .
ENV HOST=0.0.0.0 PORT=3000 DB_FILE=/data/shop.db
VOLUME /data
EXPOSE 3000
CMD ["node", "server.js"]
```

```bash
docker build -t mekong-shop . && docker run -d -p 127.0.0.1:3000:3000 --env-file .env -v mekong-data:/data --name mekong-shop mekong-shop
```

---

## 11. Real payment APIs (Cambodia)

The shop needs a way to **receive USD (or KHR) and confirm the payment**. The demo mock is only a placeholder. Options, from easiest to most involved:

### 11.1 ABA PayWay — recommended, adapter included

PayWay is ABA Bank's online payment gateway and the most common choice for Cambodian online shops. It has a dedicated **"ABA QR API"** that returns a dynamic KHQR / ABA PAY deeplink for an order, plus a transaction-check API.

- Developer portal: <https://developer.payway.com.kh>
- QR API docs: <https://developer.payway.com.kh/aba-qr-api/qr-api> (overview: <https://developer.payway.com.kh/aba-qr-api/overview>)
- Check transaction docs: <https://developer.payway.com.kh/ecommerce-checkout/check-transaction>
- **Sandbox:** base URL `https://checkout-sandbox.payway.com.kh`, register at <https://sandbox.payway.com.kh/register-sandbox/> — sandbox Merchant ID and API Key are emailed to you.
- **Production:** base URL `https://checkout.payway.com.kh`; requires a merchant account with ABA Bank (apply through your ABA relationship manager / PayWay sales). PayWay reviews integrations and requires following its QR display guidelines.

**How the included adapter (`src/payments/payway.js`) works**

1. `POST {base}/api/payment-gateway/v1/payments/generate-qr` with:
   - `req_time` (`YYYYMMDDHHmmss`), `merchant_id`, `tran_id` (= order token, ≤ 20 chars), `amount`, `currency: "USD"`, `purchase_type: "purchase"`, `payment_option: "abapay_khqr"`, `items` (base64 JSON), `lifetime` (minutes, min 3), `qr_image_template`, `extra_response_fields: ["checkout_qr_url"]`, optional `callback_url` (base64 of `${PUBLIC_URL}/api/payway/callback`), and `hash`.
   - **Hash:** `base64(HMAC_SHA512(concatenated_fields, PAYWAY_API_KEY))`, fields in this exact order, with every field occupying its slot even when empty:
     ```
     req_time, merchant_id, tran_id, amount, items, first_name, last_name, email, phone,
     purchase_type, payment_option, callback_url, return_deeplink, currency, custom_fields,
     return_params, payout, lifetime, qr_image_template, credit_narration, debit_narration,
     implode(",", extra_response_fields)
     ```
2. The response contains `qrString` (the KHQR payload), `qrImage`, `abapay_deeplink`, `checkout_qr_url` and `status: {code, message}`. Field names differ slightly between PayWay products/versions — the adapter accepts both top-level fields and a nested `data` object; **verify against the sandbox response and adjust the parser if needed** (lines around `data.qr_string || data.qrString` in `payway.js`).
3. Payment confirmation: `POST {base}/api/payment-gateway/v1/payments/check-transaction-2` with `req_time`, `merchant_id`, `tran_id` and `hash = HMAC_SHA512(req_time + merchant_id + tran_id, API_KEY)`. Response is nested: `{status:{code:"00",message:"Success!"}, data:{payment_status:"APPROVED", payment_status_code:0, ...}}`. The order is marked paid only when the API call succeeded **and** the payment status is approved (`APPROVED` / `PAID` / `payment_status_code === 0`, excluding `PRE-AUTH`). Per PayWay docs, check-transaction-2 can query a transaction for 7 days and is rate-limited (600 req/s). The shop throttles checks to one per 2.5 s per order.
4. `close-transaction` (`req_time`, `merchant_id`, `tran_id`, same hash as check) is called best-effort when a customer cancels or the order expires.
5. Optional callback: PayWay can POST to `callback_url` (JSON or form; e.g. `{tran_id, apv, status:"0", return_params, original_amount, ...}`). The shop marks the order paid if it looks approved, but still relies on `check-transaction-2` — never trust a callback alone.

**Gotchas**

- `req_time` timezone: current PayWay docs say **UTC**, older guides and sample code use **Cambodia time (UTC+7)**. This project defaults to UTC (`PAYWAY_TZ_OFFSET_MIN=0`); if the sandbox rejects the hash, set `PAYWAY_TZ_OFFSET_MIN=420`.
- `tran_id` must be unique and ≤ 20 characters (order tokens are 16).
- `items` and `callback_url` are base64-encoded; `lifetime` must be at least 3 minutes.
- PayWay's QR display guidelines (logo/spacing/labels) are mandatory for production; check the developer portal's Figma/guideline links.
- If you only want to show the QR image PayWay returns, the adapter uses `qr_image`/`qrImage`/`checkout_qr_url` as `<img src>` when it is an `https:` or `data:` URL; otherwise the storefront renders the SVG from `qr_payload` (`qrString`). The latter scans as a normal KHQR.

### 11.2 Bakong KHQR Open API (National Bank of Cambodia)

For merchants who have their **own Bakong account** and want to generate KHQR locally and confirm via NBC's API instead of going through a gateway.

- Portal / docs / registration: <https://api-bakong.nbc.gov.kh/> (`/document`, `/register`, `/renew`)
- SIT (test) base: `https://sit-api-bakong.nbc.org.kh/` · Production base: `https://api-bakong.nbc.org.kh/`
- Main endpoints: `/v1/request_token`, `/v1/verify`, `/v1/renew_token`, `/v1/generate_deeplink_by_qr`, `/v1/check_transaction_by_md5`, `_by_hash`, `_by_short_hash`, `_by_instruction_ref`, `_by_external_ref`, `_check_bakong_account`, `_by_md5_list`, `_by_hash_list`.
- Auth: email + password → bearer token; token valid **90 days** (renew endpoint; renewal reminder email 3 days before expiry). Registration is rate-limited (per NBC docs, **100 requests/day** for the register endpoint), so script/verify your calls.
- QR generation: use the official **KHQR SDK** (or implement EMVCo TLV + CRC yourself — `src/qr.js` shows the TLV/CRC mechanics) with your registered merchant account (`bakong_account_id`). Confirmation is by transaction hash/md5 through the endpoints above.
- Docs (PDF): [Bakong Open API Document](https://bakong.nbc.gov.kh/download/KHQR/integration/Bakong%20Open%20API%20Document.pdf), [QR Payment Integration](https://bakong.nbc.gov.kh/download/KHQR/integration/QR%20Payment%20Integration.pdf), [KHQR SDK Document](https://bakong.nbc.gov.kh/download/KHQR/integration/KHQR%20SDK%20Document.pdf).
- To use it here, write a new payment adapter (see §8.3): `createPayment` builds the KHQR payload with your Bakong account and `checkPayment` calls `check_transaction_by_md5` with the payload's md5. The mock provider is a template for the payload side.

### 11.3 Other Cambodian options

Cambodian banks and payment institutions offer merchant QR / online payment APIs with their own onboarding and documentation: **Wing**, **ACLEDA**, **Pi Pay**, **Canadia Bank**, **Chip Mong Bank**, **TrueMoney**, and KHQR through most bank merchant accounts. Most use the same KHQR rail and provide either a gateway API (like PayWay) or a static/dynamic QR with webhook or statement reconciliation. Ask each provider for: USD settlement, dynamic QR per order, a transaction-status API or webhook, sandbox access, and per-transaction fees.

### 11.4 What you need to open a merchant account

Typically: a registered business in Cambodia (Ministry of Commerce), a bank account with the provider, a website/app with the shop's terms, contact details and QR display, and KYC documents. A personal ABA account alone is usually not enough for PayWay production — plan for a business entity and a few days to a few weeks of onboarding. Payment service regulations are administered by the National Bank of Cambodia; operate through a licensed provider rather than collecting KHQR payments into a personal account at scale.

---

## 12. Real game top-up & Robux APIs

The shop delivers three product types: **Robux**, **game currencies** (MLBB, Free Fire, ROS), and **gift cards / licence keys**. They have different sourcing realities.

### 12.1 Roblox / Robux — read this first

- **There is no official Roblox API to send Robux to an arbitrary user's account.** Roblox's public APIs (`users.roblox.com`, thumbnails) only let you look up usernames/avatars — which the shop uses for `ROBLOX_LOOKUP=live`.
- **Open Cloud does not expose group payouts.** Roblox staff stated (Developer Forum, 2026) that group-payout endpoints will not be opened to Open Cloud for security reasons. The old `groups.roblox.com/v1/groups/{groupId}/payouts` endpoint requires an authenticated session cookie and 2FA, is not an API for third parties, and automating it violates Roblox's expectations and puts your accounts at risk.
- **Legitimate routes:**
  1. **Roblox gift cards / codes** bought from authorized distributors or regional wholesalers and delivered from stock. The shop already sells these through `/gift` and `keys_inventory` (admin → Keys → paste codes). This is the safest and simplest way to sell "Robux" without a supplier API: the customer redeems the code at `roblox.com/redeem`.
  2. **Authorized reseller / distributor programs** (regional Roblox gift-card distributors, or aggregators that list Roblox gift cards — e.g. UniPin, Topix.one).
  3. **Grey-market "Robux resellers"** who offer API delivery to usernames: they typically use group payouts, stolen cards, or region abuse. Consequences include Roblox clawbacks/reversals, customer chargebacks, account/group bans, and possible legal exposure. If you use one anyway, treat every delivery as high-risk and keep a reserve for disputes.
- **In this codebase:** with `TOPUP_PROVIDER=farameng` or `topix`, the adapters as shipped handle **game orders** only (`items[0].game_code` is looked up in the game mapping). A Robux order (`kind: 'robux'`, no `game_code`) will fail with "No … mapping for game". Sell Robux as gift-card codes, or add a branch in your chosen adapter if the supplier really offers a Robux API (Topix.one advertises one — implement it in `src/topup/topix.js` for `row.kind === 'robux'` using `item.username` and `item.robux`, and map the pack/denomination).

### 12.2 Official publisher / first-party programs

Game publishers run official top-up portals and partner programs: Moonton (Mobile Legends), Garena (Free Fire), Tencent/Level Infinite (PUBG Mobile, etc.). These usually require a registered company, a signed partnership agreement and volume commitments; they are not self-serve. For a new small shop, start with an aggregator below and move to direct partnerships once volume justifies it.

### 12.3 Aggregators and reseller APIs

These providers hold the publisher/distributor relationships (or resell other aggregators) and expose an HTTP API you can call per order. Most require signup, KYC/business info, and a **prepaid balance** (top up via bank transfer or USDT). Prices and game coverage change constantly — compare before committing.

| Provider | Where | Model / notes | In this repo |
|---|---|---|---|
| **Smile.One** | <https://docs.smile.one/> (Role Check API, Game Order API, Payment Notification API docs) | Major game top-up aggregator (MLBB, Free Fire via Garena, etc.). Merchant/API partner onboarding; signature verification and IP whitelisting are typical. | Not directly — used via Farameng or your own adapter |
| **UniPin** | <https://www.unipin.com/developer-portal> · docs <https://developer.unipin.com/> · sales `bd@unipin.com` | Partner account required. Dev base `https://dev-api.unipin.com`, production `https://api.unipin.com`. Flow: Game List → Game Detail → Validate User → Create Order → Order Inquiry. Also has a reseller platform. | Not directly |
| **Farameng** | <https://www.farameng.site/docs> | Partner API v2 that places top-ups on **your own** connected Smile.One / Garena / Midasbuy / NetEase accounts, or its provider connections; prepaid wallet with a small per-order fee; JSON over HTTPS with `x-api-key`; endpoints `/api/v2/check-id`, `/api/v2/orders`, `/api/v2/orders/{ref}`, plus providers/connections/games/products/balance. | **Yes** — `src/topup/farameng.js` (`TOPUP_PROVIDER=farameng`) |
| **Topix.one** | <https://topix.one> | Reseller API for 200+ games (MLBB, BGMI UC, Free Fire, Robux, PUBG Mobile, …), one USD balance, player name check, 24/7 automatic delivery, USDT top-ups. | **Yes** — `src/topup/topix.js` (`TOPUP_PROVIDER=topix`); status/player-check calls documented in their console — verify before going live |
| **Digiflazz** | <https://id.digiflazz.com/docs/api/> | Indonesian aggregator (pulsa, game top-ups, e-wallet), IDR, prepaid deposit, API key + MD5 signature. Strong for Indonesia, limited for global SKUs. | No |
| **Apigames** | <https://docs.apigames.id/> | Indonesian reseller (`https://v1.apigames.id/merchant/[merchant_id]/...`), resells Smile.One/UniPin; IDR deposit. | No |
| **Coda (Codashop)** | <https://docs.coda.co> | Coda's direct top-up / merchant integration docs for game publishers and partners. | No |
| Regional/community resellers (KhmerTopUp, Bay2Game, Fox Store, Limblox, PandyHub, …) | — | Often advertised in Roblox/game communities. **Not verified** by this project; they may have no public API or may be informal. Check legitimacy, payment methods, refund policy and reviews before sending money. | No |

**How to wire Farameng (`TOPUP_PROVIDER=farameng`)**

1. Create a Farameng partner account, get approved, connect your provider accounts (or use theirs), generate an API key.
2. Put `FARAMENG_API_KEY` in `.env`. Adjust `FARAMENG_GAMES_JSON` so each game code in your shop maps to the right `provider`, `region`, `game` slug.
3. In each pack's `provider_ref` (SQLite `game_packs.provider_ref`, or re-seed/update `src/db.js`) put the aggregator's **`product_id`** for that denomination. The seeded `provider_ref` values (`mlbb-86`, …) are placeholders.
4. Set `TOPUP_PROVIDER=farameng`, restart, and place a small live test order. Check `/admin` → Orders: `processing` orders are polled via `GET /api/v2/orders/{token}` while the order page is open; you can always resolve manually.

**How to wire Topix.one (`TOPUP_PROVIDER=topix`)**

1. Sign up at <https://topix.one>, fund your USD balance, get the API key and read the console docs for the exact base URL and response format (the adapter assumes `POST {TOPIX_BASE_URL}/topix_reseller_topup_api` with `{api_key, game, userid, serverid?, denom, reference}` — confirm against the console).
2. Set `TOPIX_API_KEY`, `TOPIX_BASE_URL`, and `TOPIX_GAMES_JSON` (`game`, `server_field`).
3. Put Topix **denom codes** in `game_packs.provider_ref`.
4. Topix validates the player when the order is placed, so `lookupPlayer` returns OK without a nickname; unknown statuses stay `processing` (never auto-failed).

**Operational advice**

- Always test with the smallest pack first; check that the player lookup returns real nicknames before accepting money.
- Keep a float on the aggregator; an order paid by the customer while your supplier balance is empty will fail after payment. The admin panel lets you mark it delivered later or refund manually.
- Treat timeouts as `processing` (already done in both adapters) and reconcile with the supplier console before resolving.
- Prices on aggregators move with exchange rates and promotions; review your pack prices regularly (Admin → Settings only edits Robux right now; game/key prices live in SQLite `game_packs.price_cents` / `keys_products.price_cents`).

### 12.4 Gift cards and licence keys

- **Roblox gift cards:** buy digital codes from authorized distributors/wholesalers (or aggregators that list them) and load them via **Admin → Keys** (choose the `gift` product, paste one code per line). Customers get a code after payment.
- **Software licence keys:** source from authorised distributors or your own wholesale accounts; same inventory mechanism.
- `POST /api/admin/keys` and the admin form insert codes with `INSERT OR IGNORE`, so re-pasting a list is safe; used codes are never re-issued.
- The seeded `DEMO-…` codes are fake. Replace them (or delete the demo products in SQLite) before going live.

---

## 13. Adding a provider

**New payment provider** (example skeleton for a Bakong/KHQR adapter):

```js
// src/payments/bakong.js
const env = require('../env');
module.exports = {
  name: 'bakong',
  isMock: false,
  async createPayment(order) {
    const payload = buildKhqr({ account: env.BAKONG_ACCOUNT, amountCents: order.amount_cents, bill: order.token });
    return { qr_payload: payload, qr_image: null, deep: null };
  },
  async checkPayment(order) {
    const md5 = require('node:crypto').createHash('md5').update(order.qr_payload).digest('hex');
    const r = await fetch(`${env.BAKONG_BASE_URL}/v1/check_transaction_by_md5`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.BAKONG_TOKEN}` },
      body: JSON.stringify({ md5 }),
    });
    const j = await r.json();
    const paid = j.responseCode === 0 && j.data && j.data.hash; // adapt to the real response shape
    return { paid: !!paid, ref: j.data && j.data.externalRef || null };
  },
  async closePayment() {},
};
```

Then register it in `src/payments/index.js` (`providers.bakong = require('./bakong')`) and add env variables to `src/env.js` and `.env.example`. No other code changes are needed.

**New top-up provider:** implement `lookupPlayer`, `fulfil`, optional `check` (see §8.4), register in `src/topup/index.js`, add env variables, set `TOPUP_PROVIDER` to its name.

**New game:** insert into `games` (`code`, `name`, `currency_label`, `needs_zone`, `color`, `emoji`, `sort`) and `game_packs` (`game_code`, `name`, `amount`, `price_cents`, `stock`, `sort`, `provider_ref`) in SQLite (or extend the seed in `src/db.js` before first run), add a mapping in `FARAMENG_GAMES_JSON` / `TOPIX_GAMES_JSON`, and add a route + page in `public/app.js` if you want a dedicated URL (existing pages are `/mlbb`, `/ros`, `/freefire`). Remember `SPA_ROUTES` in `server.js` for new page paths.

---

## 14. Security checklist

- [x] **Server-side pricing** — clients send only usernames/player IDs/pack IDs/quantities.
- [x] **Guarded state transitions** — SQL updates include `WHERE status = …`, so duplicate callbacks/polls cannot double-pay or double-fulfil; key allocation and stock updates run inside SQLite transactions.
- [x] **Real-provider verification** — payment is confirmed by an API call (`check-transaction-2`), not by trusting a redirect or callback body. Keep it that way when adding providers.
- [x] **Admin API behind a token** — admin routes reject requests without `X-Admin-Token`; login endpoint rate-limited.
- [x] **Output escaping** — all dynamic text in the storefront and admin is escaped before insertion into HTML (`esc()`); CSP forbids inline and third-party scripts.
- [x] **Body size cap** (64 KB), path-traversal guard for static files, security headers (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, CSP).
- [x] **Rate limits** — in-memory per-IP limits on lookup, order creation, track, simulate-pay and admin login. Single-process only; for multi-instance setups move limits to a shared store.
- [ ] **Change `ADMIN_TOKEN`** from the default and keep `.env` out of version control (`.gitignore` already excludes it).
- [ ] **HTTPS everywhere** and `HOST=127.0.0.1` behind the reverse proxy (otherwise `X-Forwarded-For` can be spoofed to bypass rate limits).
- [ ] **Backups** of `data/shop.db`; test restoring one.
- [ ] **Secrets hygiene** — PayWay/Farameng/Topix keys only in `.env`, never in frontend code; rotate if leaked. Note the top-up adapters send credentials to the provider from the server only.
- [ ] **Chat and feedback** are unauthenticated (thread token = capability). They are rate-limited only lightly; add a CAPTCHA (e.g. Turnstile) or moderation if you get spam.
- [ ] **Roblox username validation** — the live lookup calls Roblox's public API from your server; keep the 6 s timeout and fallback behaviour, and cache if traffic grows.
- [ ] **Review the order page's public token model** — anyone with the token can view/cancel an unpaid order. Tokens are 96-bit random (`base64url`), not enumerable.

---

## 15. Tests and troubleshooting

### Tests

```bash
npm test
```

`scripts/smoke-test.js` spawns `server.js` on a random port with a throwaway SQLite file and asserts **57 checks** across: health/config/reviews, Roblox lookup, pack + custom orders, duplicate/validation errors, status polling, simulate-pay delivery, stock decrement, cancel, feedback, track, game lookup/order/deliver, key/gift order + code delivery + out-of-stock, chat thread/send/auto-ack/poll/rate, admin auth, overview stats, orders list, admin reply, mark-paid, sale start/apply/end, review add/public, key inventory add, unknown product rejection. Expected output ends with `All 57 checks passed ✅`.

A separate browser-DOM integration test (jsdom, not shipped — lives in the session temp folder) exercised the storefront and admin UI end-to-end: **102 assertions passed** (Khmer default + EN toggle, theme, Robux lookup/packs/custom/cart replace/buy/pay/feedback, MLBB zone lookup/qty/reorder/cancel/pay-again, Free Fire/ROS/gift/keys pages, track, chat, admin login/stats/orders/mark-paid/chats/reviews/feedback/keys/settings/sale/logout).

### Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `Cannot find module 'node:sqlite'` or syntax error on startup | Node is older than 22.5. Upgrade Node. |
| `ExperimentalWarning: SQLite is an experimental feature` | Normal on Node 22.x; ignore or run Node 24+. |
| `EADDRINUSE` | Another process (or a previous server) uses the port: `PORT=3001 npm start` or kill it. |
| Order creation returns `payment_unavailable` (502) | `PAYMENT_PROVIDER=payway` without valid `PAYWAY_MERCHANT_ID`/`PAYWAY_API_KEY`, or PayWay rejected the request. Check server logs; verify sandbox credentials and `PAYWAY_TZ_OFFSET_MIN`. |
| PayWay returns a hash/signature error | Usually `req_time` timezone (`PAYWAY_TZ_OFFSET_MIN=420`), wrong key, or a missing/extra field in the hash string. Compare with the current docs page; every hash slot must be present even if empty. |
| PayWay returns success but no QR appears | Response field naming differs — log the raw `generate-qr` response in sandbox and adjust the parser in `src/payments/payway.js` (`data.qr_string || data.qrString || …`). |
| Customer paid but order stays `pending_payment` | Status poll calls `check-transaction-2`; check server logs, confirm `tran_id` matches the order token, and use Admin → **Mark paid** as a fallback. |
| Order stuck in `processing` with real provider | Supplier timeout or unknown status. Wait a minute and refresh; if still stuck, reconcile with the supplier console and use Admin → **Resolve** (delivered/failed). |
| Robux order fails under `TOPUP_PROVIDER=farameng`/`topix` | Expected: those adapters only fulfil game orders. Use gift-card codes for Robux or add a Robux branch (§12.1). |
| Game order fails with "Pack has no provider_ref" | Fill `game_packs.provider_ref` with the supplier's product/denom code. |
| `demo_disabled` on simulate-pay | You switched `PAYMENT_PROVIDER` away from `mock`; demo payments are disabled by design. |
| Real provider seems to "deliver everything instantly for free" | Typo in `PAYMENT_PROVIDER` / `TOPUP_PROVIDER` — unknown names silently fall back to `mock`. Check `/api/health` (`payment_provider`, `topup_provider`) and the startup banner. |
| QR in demo mode doesn't scan in ABA/Bakong | The mock payload is not a registered KHQR; demo only. Real QR comes from PayWay/Bakong. |
| Want a clean shop | `npm run reset-db` then restart; deletes all orders, settings, keys and reviews. |
| Admin page says wrong token | Token must match `ADMIN_TOKEN` in `.env`; the browser stores it in `localStorage` (`mekong.admin`) — log out or clear site data after changing it. |

---

## 16. FAQ & notes

**Is this legal to run?** Operating a shop in Cambodia involves normal business obligations (business registration, tax registration with the General Department of Taxation, consumer disclosures) and payment rules: collect payments through a licensed provider's merchant account (ABA PayWay, a bank, or a licensed payment institution) rather than a personal account at scale. Selling game currencies and gift cards should respect each publisher's terms (Roblox, Moonton, Garena) — authorized distributors and aggregators exist for this reason. This README is technical documentation, not legal advice.

**How do I change prices?** Robux: Admin → Settings. Games and keys: update `game_packs.price_cents`, `game_packs.stock`, `game_packs.active` and `keys_products.price_cents` in `data/shop.db` (or edit the seed in `src/db.js` and reset the DB). A small SQLite client or `node -e` script works.

**How do I change the Khmer/English text?** All UI strings live in the `I18N` dictionary near the top of `public/app.js` (`km` and `en` objects). The default language is Khmer; toggle persists in `localStorage` (`mekong.lang`).

**Can I use this with another database or multiple processes?** `node:sqlite` is a single-file embedded database — perfect for one process. For horizontal scaling you would move the data layer (`src/db.js`) to Postgres/MySQL and the rate limiter to Redis; the rest of the code is storage-agnostic apart from raw SQL.

**Does the chat need WebSockets?** No. The widget creates a thread once (`POST /api/chat/thread`), polls `GET /api/chat/poll?after=<id>` on an interval, and the admin panel polls thread lists/messages. The first customer message triggers one localized auto-acknowledgement (`bot` sender); replies from `/admin` appear as `admin`.

**Where is the data?** Everything is in `data/shop.db` (SQLite, WAL mode): `settings`, `games`, `game_packs`, `keys_products`, `keys_inventory`, `orders`, `order_items`, `reviews`, `feedback`, `chat_threads`, `chat_messages`.

**What was verified when?** The API links, endpoints, field names and sandbox/production base URLs in §11–§12 were checked against the providers' public documentation in **December 2026**. Providers change endpoints, response shapes and fees without notice — always confirm against the current docs and test in sandbox before taking real money. Items explicitly marked unverified in §12.3 were not checked.

---

*Built as a self-contained, zero-dependency Node.js project. Run `npm start` and it works; swap `PAYMENT_PROVIDER` / `TOPUP_PROVIDER` and add credentials when you are ready for real orders.*
