'use strict';
/**
 * Mekong Shop — admin panel (vanilla JS).
 * Auth: ADMIN_TOKEN from .env, sent as X-Admin-Token header and kept in localStorage.
 * Tabs: Orders, Chats, Reviews, Feedback, Keys, Settings.
 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = $('#admin');

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
    del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
  };

  let token = LS.get('mekong.admin', '');
  let tab = 'orders';
  let refreshTimer = null;

  const data = {
    overview: null, provider: null, env: null, orders: [], chats: [], chatToken: null,
    chatMsgs: [], reviews: [], feedback: [], settings: null, keys: null, ordFilter: '',
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtUsd(cents) { return '$' + (Math.round(Number(cents) || 0) / 100).toFixed(2); }
  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return d.toISOString().slice(0, 16).replace('T', ' '); }
  }
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function stopTimer() { if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; } }

  async function rawFetch(path, opts = {}) {
    return fetch(path, {
      method: opts.method || 'GET',
      headers: {
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.auth === false ? {} : { 'X-Admin-Token': token }),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    });
  }

  async function adm(path, opts = {}) {
    let res;
    try { res = await rawFetch(path, opts); }
    catch { throw Object.assign(new Error('network'), { code: 'network' }); }
    let json;
    try { json = await res.json(); } catch { json = { ok: false, error: 'bad_response' }; }
    if (res.status === 401) {
      logout();
      throw Object.assign(new Error('unauthorized'), { code: 'unauthorized' });
    }
    if (!json || json.ok !== true) {
      throw Object.assign(new Error((json && json.error) || 'error'), { code: (json && json.error) || 'error' });
    }
    return json;
  }

  // ── Login ──────────────────────────────────────────────────
  function renderLogin(errText) {
    stopTimer();
    root.innerHTML = `<div class="card loginCard">
      <h1>🔐 Admin · Mekong Shop</h1>
      <p>Sign in with the <code>ADMIN_TOKEN</code> from your <code>.env</code> file to manage orders, chats, keys and settings.</p>
      <label class="field"><span>Admin token</span>
        <input id="admToken" type="password" autocomplete="current-password" placeholder="ADMIN_TOKEN">
      </label>
      <div class="err" id="admLoginErr" ${errText ? '' : 'hidden'}>${esc(errText || '')}</div>
      <div class="btnRow"><button class="btn wide" id="admLoginBtn" type="button">Sign in</button></div>
    </div>`;
    const inp = $('#admToken', root);
    const btn = $('#admLoginBtn', root);
    const err = $('#admLoginErr', root);
    inp.focus();
    async function submit() {
      const val = inp.value.trim();
      if (!val) return;
      err.hidden = true;
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const res = await rawFetch('/api/admin/login', { method: 'POST', body: { token: val }, auth: false });
        const j = await res.json().catch(() => ({}));
        if (res.ok && j.ok) {
          token = val;
          LS.set('mekong.admin', token);
          await boot();
        } else {
          err.textContent = 'Wrong token. Check ADMIN_TOKEN in your .env file.';
          err.hidden = false;
          btn.disabled = false; btn.textContent = 'Sign in';
        }
      } catch {
        err.textContent = 'Network error — is the server running?';
        err.hidden = false;
        btn.disabled = false; btn.textContent = 'Sign in';
      }
    }
    btn.addEventListener('click', submit);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
  }

  function logout() {
    token = '';
    LS.del('mekong.admin');
    stopTimer();
    renderLogin('');
  }

  // ── Data ───────────────────────────────────────────────────
  async function loadAll() {
    const [ov, ord, ch, rv, fb, st, ky] = await Promise.all([
      adm('/api/admin/overview'),
      adm('/api/admin/orders?limit=200'),
      adm('/api/admin/chats'),
      adm('/api/admin/reviews'),
      adm('/api/admin/feedback'),
      adm('/api/admin/settings'),
      adm('/api/admin/keys'),
    ]);
    data.overview = ov.stats;
    data.provider = ov.provider;
    data.env = ov.env;
    data.orders = ord.orders || [];
    data.chats = ch.threads || [];
    data.reviews = rv.items || [];
    data.feedback = fb.items || [];
    data.settings = st;
    data.keys = ky;
    if (data.chatToken && !data.chats.some((t) => t.token === data.chatToken)) {
      data.chatToken = null; data.chatMsgs = [];
    }
  }

  async function reload() {
    await loadAll();
    renderBody();
  }

  // ── Shell ──────────────────────────────────────────────────
  const TABS = [
    ['orders', '📦 Orders'], ['chats', '💬 Chats'], ['reviews', '⭐ Reviews'],
    ['feedback', '📝 Feedback'], ['keys', '🔑 Keys'], ['settings', '⚙️ Settings'],
  ];

  async function boot() {
    stopTimer();
    root.innerHTML = `<div class="admTop">
        <h1>⚙️ Admin <span class="admBadge">Mekong Shop</span></h1>
        <div class="topActions">
          <button class="chipBtn" id="admRefresh" type="button">↻ Refresh</button>
          <button class="chipBtn" id="admLogout" type="button">Log out</button>
        </div>
      </div>
      <div class="admTabs" id="admTabs"></div>
      <div id="admBody"><div class="loading"><span class="spinner"></span></div></div>`;
    $('#admLogout').addEventListener('click', logout);
    $('#admRefresh').addEventListener('click', async () => {
      try { await reload(); toast('Refreshed'); } catch (e) { if (e.code !== 'unauthorized') toast('Refresh failed: ' + e.code); }
    });
    renderTabs();
    try {
      await loadAll();
    } catch (e) {
      const body = $('#admBody');
      if (token && body && e.code !== 'unauthorized') {
        body.innerHTML = `<div class="admCard"><div class="err">${esc(e.code === 'network' ? 'Network error' : 'Failed to load: ' + e.code)}</div></div>`;
      }
      return;
    }
    if (token && $('#admBody')) {
      renderBody();
      refreshTimer = setInterval(autoRefresh, 6000);
    }
  }

  function renderTabs() {
    const tabs = $('#admTabs');
    if (!tabs) return;
    tabs.innerHTML = TABS.map(([id, label]) => `<button type="button" data-tab="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`).join('');
    tabs.onclick = (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      tab = b.dataset.tab;
      renderTabs();
      if (tab === 'chats' && data.chatToken) openThread(data.chatToken);
      else renderBody();
    };
  }

  async function autoRefresh() {
    if (!token || document.hidden) return;
    const ae = document.activeElement;
    if (ae && ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName)) return;
    try {
      if (tab === 'chats') {
        const ch = await adm('/api/admin/chats');
        data.chats = ch.threads || [];
        if (data.chatToken) {
          const mm = await adm(`/api/admin/chats/${encodeURIComponent(data.chatToken)}/messages`);
          data.chatMsgs = mm.messages || [];
        }
        if (tab === 'chats') renderBody();
      } else if (tab === 'orders') {
        const [ord, ov] = await Promise.all([adm('/api/admin/orders?limit=200'), adm('/api/admin/overview')]);
        data.orders = ord.orders || [];
        data.overview = ov.stats;
        if (tab === 'orders') renderBody();
      }
    } catch { /* next tick retries */ }
  }

  // ── Views ──────────────────────────────────────────────────
  function statsHtml() {
    const s = data.overview || {};
    const cards = [
      ['Today (delivered)', fmtUsd(s.today_delivered_cents || 0), `${s.today_delivered_count || 0} orders`],
      ['Total delivered', fmtUsd(s.delivered_cents || 0), `${s.delivered_count || 0} orders`],
      ['Awaiting payment', String(s.pending_payment || 0), 'pending_payment'],
      ['Processing', String(s.processing || 0), 'needs fulfilment'],
      ['Failed', String(s.failed || 0), 'needs attention'],
      ['All orders', String(s.orders_total || 0), data.provider ? `${data.provider.payment} / ${data.provider.topup}` : ''],
    ];
    return `<div class="statGrid">${cards.map(([label, val, sub]) => `<div class="stat"><small>${esc(label)}</small><b>${esc(val)}</b><span class="muted small">${esc(sub)}</span></div>`).join('')}</div>`;
  }

  function orderLine(i, kind) {
    if (kind === 'robux') return `${i.robux} R$ → @${i.username}`;
    if (i.game_code && i.game_code !== 'key' && i.game_code !== 'gift') {
      return `${i.name} ×${i.qty} → ID ${i.username}${i.zone ? ' (' + i.zone + ')' : ''}`;
    }
    return `${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}${i.username ? ' → @' + i.username : ''}${i.code ? ' [' + i.code + ']' : ''}`;
  }

  function orderRowHtml(o) {
    const canMarkPaid = o.status === 'pending_payment' || o.status === 'processing';
    return `<div class="ordRow">
      <div class="ordHead">
        <span class="otok">${esc(o.token)}</span>
        <span class="st ${esc(o.status)}">${esc(o.status)}</span>
        <span class="tag">${esc(o.kind)}${o.key_kind ? ' · ' + esc(o.key_kind) : ''}</span>
        <span class="oamt">${fmtUsd(o.amount_cents)}</span>
      </div>
      <div class="ordMeta">
        ${esc(fmtDate(o.created_at))} · pay: ${esc(o.payment_provider)}${o.provider_ref ? ' · ref ' + esc(o.provider_ref) : ''}${o.demo ? ' · demo' : ''}${o.error ? ' · <span style="color:#ff9c9c">' + esc(o.error) + '</span>' : ''}<br>
        ${o.items.map((i) => esc(orderLine(i, o.kind))).join(' · ')}
        ${o.codes && o.codes.length ? '<br>codes: <code>' + o.codes.map(esc).join('</code> <code>') + '</code>' : ''}
      </div>
      <div class="ordActs">
        ${canMarkPaid ? `<button class="btn sm green" type="button" data-act="mark-paid" data-token="${esc(o.token)}">${o.status === 'pending_payment' ? 'Mark paid & fulfil' : 'Fulfil / retry'}</button>` : ''}
        ${o.status === 'processing' ? `<button class="btn sm soft" type="button" data-act="resolve" data-result="delivered" data-token="${esc(o.token)}">Force delivered</button>
          <button class="btn sm danger" type="button" data-act="resolve" data-result="failed" data-token="${esc(o.token)}">Mark failed</button>` : ''}
        <a class="btn sm soft" href="/order/${esc(o.token)}" target="_blank" rel="noopener">Open ↗</a>
      </div>
    </div>`;
  }

  function paintOrders() {
    const box = $('#ordList');
    if (!box) return;
    const q = String(data.ordFilter || '').trim().toLowerCase();
    const list = !q ? data.orders : data.orders.filter((o) => {
      const hay = [
        o.token, o.status, o.kind, o.key_kind || '', o.error || '', o.provider_ref || '',
        ...(o.items || []).map((i) => `${i.username || ''} ${i.name || ''} ${i.zone || ''} ${i.robux == null ? '' : i.robux}`),
        ...(o.codes || []),
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });
    box.innerHTML = `<div class="admCard">${list.length ? list.map(orderRowHtml).join('') : '<div class="emptyBox">No orders match.</div>'}</div>`;
    box.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => onOrderAction(b)));
  }

  async function onOrderAction(btn) {
    const tok = btn.dataset.token;
    const act = btn.dataset.act;
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = 'Working…';
    try {
      if (act === 'mark-paid') {
        const res = await adm(`/api/admin/orders/${encodeURIComponent(tok)}/mark-paid`, { method: 'POST', body: {} });
        toast(`Order ${tok}: ${res.order.status}`);
      } else if (act === 'resolve') {
        const res = await adm(`/api/admin/orders/${encodeURIComponent(tok)}/resolve`, {
          method: 'POST', body: { result: btn.dataset.result, note: 'resolved by admin' },
        });
        toast(`Order ${tok}: ${res.order.status}`);
      }
      await loadAll();
      renderBody();
    } catch (e) {
      if (e.code !== 'unauthorized') {
        toast('Failed: ' + e.code);
        btn.disabled = false; btn.textContent = old;
      }
    }
  }

  function ordersView() {
    return `${statsHtml()}
      <div class="admCard" style="padding:10px 12px">
        <input id="ordFilter" type="text" placeholder="Filter by token, status, kind, username, code…" value="${esc(data.ordFilter)}" autocomplete="off">
      </div>
      <div id="ordList"></div>`;
  }

  function bindOrders() {
    const f = $('#ordFilter');
    if (f) f.addEventListener('input', () => { data.ordFilter = f.value; paintOrders(); });
    paintOrders();
  }

  function chatsView() {
    if (!data.chats.length) return `<div class="admCard"><div class="emptyBox">No support conversations yet. They appear here when a customer opens the chat widget.</div></div>`;
    const threads = data.chats.map((t) => `<button type="button" class="thrItem ${t.token === data.chatToken ? 'on' : ''}" data-thr="${esc(t.token)}">
      <b>${esc(t.name)}${t.rating ? ' · ' + '★'.repeat(t.rating) : ''}</b>
      <small>${esc(t.last_text || '')}</small>
      <small>${esc(fmtDate(t.last_at))} · ${t.msg_count} msg</small>
    </button>`).join('');
    const pane = data.chatToken
      ? `<div class="admChatMsgs" id="admChatMsgs">${data.chatMsgs.length ? data.chatMsgs.map((m) => `<div class="msg ${m.sender === 'admin' ? 'me' : 'them'}"><span class="who-lbl">${esc(m.sender)}</span>${esc(m.text)}</div>`).join('') : '<div class="emptyBox">No messages</div>'}</div>
        <form id="admReplyForm" class="row" autocomplete="off">
          <input id="admReply" type="text" maxlength="1000" placeholder="Reply as support…">
          <button class="btn sm" type="submit">Send</button>
        </form>`
      : `<div class="admCard"><div class="emptyBox">Pick a conversation on the left.</div></div>`;
    return `<div class="chatLayout">
      <div class="admCard" style="padding:10px">${threads}</div>
      <div>${pane}</div>
    </div>`;
  }

  async function openThread(tok) {
    data.chatToken = tok;
    try {
      const res = await adm(`/api/admin/chats/${encodeURIComponent(tok)}/messages`);
      data.chatMsgs = res.messages || [];
    } catch { data.chatMsgs = []; }
    renderBody();
    const box = $('#admChatMsgs');
    if (box) box.scrollTop = box.scrollHeight;
  }

  function bindChats() {
    $$('[data-thr]', root).forEach((b) => b.addEventListener('click', () => openThread(b.dataset.thr)));
    const form = $('#admReplyForm');
    if (form) form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = $('#admReply');
      const text = inp.value.trim();
      if (!text || !data.chatToken) return;
      inp.value = '';
      try {
        await adm(`/api/admin/chats/${encodeURIComponent(data.chatToken)}/reply`, { method: 'POST', body: { text } });
        const [mm, ch] = await Promise.all([
          adm(`/api/admin/chats/${encodeURIComponent(data.chatToken)}/messages`),
          adm('/api/admin/chats'),
        ]);
        data.chatMsgs = mm.messages || [];
        data.chats = ch.threads || [];
        renderBody();
        const box = $('#admChatMsgs'); if (box) box.scrollTop = box.scrollHeight;
        const ni = $('#admReply'); if (ni) ni.focus();
      } catch (err) {
        if (err.code !== 'unauthorized') { toast('Reply failed: ' + err.code); inp.value = text; }
      }
    });
  }

  function reviewsView() {
    const list = data.reviews.map((r) => `<div class="ordRow">
      <div class="ordHead">
        <b>${esc(r.name)}</b>
        <span class="tag">${'★'.repeat(Math.max(1, Math.min(5, r.rating || 5)))}</span>
        ${r.shown ? '' : '<span class="tag used">hidden</span>'}
        <span class="ordMeta" style="margin-left:auto">${esc(fmtDate(r.at))}</span>
      </div>
      <div class="ordMeta">${esc(r.text)}</div>
      <div class="ordActs"><button class="btn sm danger" type="button" data-del-review="${r.id}">Delete</button></div>
    </div>`).join('');
    return `<div class="admCard">
        <h3>Add a review</h3>
        <div class="monoGrid">
          <label class="field"><span>Name</span><input id="rvName" type="text" maxlength="40" placeholder="Customer name"></label>
          <label class="field"><span>Rating</span><select id="rvRating"><option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option><option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option></select></label>
        </div>
        <label class="field"><span>Text</span><textarea id="rvText" maxlength="500" placeholder="Review text shown on the home page"></textarea></label>
        <button class="btn sm" id="rvAdd" type="button">Add review</button>
      </div>
      <div class="admCard">
        <h3>Reviews (${data.reviews.length})</h3>
        ${list || '<div class="emptyBox">No reviews yet.</div>'}
      </div>`;
  }

  function bindReviews() {
    const add = $('#rvAdd');
    if (add) add.addEventListener('click', async () => {
      const name = $('#rvName').value.trim() || 'Customer';
      const text = $('#rvText').value.trim();
      const rating = Number($('#rvRating').value) || 5;
      if (text.length < 2) { toast('Write at least 2 characters'); return; }
      add.disabled = true;
      try {
        await adm('/api/admin/reviews', { method: 'POST', body: { name, text, rating } });
        toast('Review added');
        await reload();
      } catch (e) {
        if (e.code !== 'unauthorized') { toast('Failed: ' + e.code); add.disabled = false; }
      }
    });
    $$('[data-del-review]', root).forEach((b) => b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await adm('/api/admin/reviews/' + encodeURIComponent(b.dataset.delReview), { method: 'DELETE' });
        toast('Review deleted');
        await reload();
      } catch (e) {
        if (e.code !== 'unauthorized') { toast('Failed: ' + e.code); b.disabled = false; }
      }
    }));
  }

  function feedbackView() {
    if (!data.feedback.length) return `<div class="admCard"><div class="emptyBox">No customer feedback yet.</div></div>`;
    return `<div class="admCard">
      <h3>Feedback from delivered orders (${data.feedback.length})</h3>
      ${data.feedback.map((f) => `<div class="ordRow">
        <div class="ordHead"><a class="otok" href="/order/${esc(f.token)}" target="_blank" rel="noopener">${esc(f.token)} ↗</a><span class="ordMeta" style="margin-left:auto">${esc(fmtDate(f.at))}</span></div>
        <div class="ordMeta">${esc(f.text)}</div>
      </div>`).join('')}
    </div>`;
  }

  function keysView() {
    const products = (data.keys && data.keys.products) || [];
    if (!products.length) return `<div class="admCard"><div class="emptyBox">No key products.</div></div>`;
    return products.map((p) => {
      const free = p.codes.filter((c) => !c.used_by_order).length;
      const rows = p.codes.map((c) => `<tr>
        <td><code>${esc(c.code)}</code></td>
        <td>${c.used_by_order ? '<span class="tag used">used</span>' : '<span class="tag free">free</span>'}</td>
        <td>${c.used_by_order ? `<a href="/order/${esc(c.used_by_order)}" target="_blank" rel="noopener">${esc(c.used_by_order)}</a>` : '—'}</td>
      </tr>`).join('');
      return `<div class="admCard">
        <h3>${esc(p.name)} <span class="tag">${esc(p.kind)}</span> <span class="tag free">${free} free</span> <span class="tag">${fmtUsd(p.price_cents)}</span></h3>
        <div style="overflow-x:auto"><table class="tbl">
          <thead><tr><th>Code</th><th>Status</th><th>Used by order</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="3" class="muted">No codes yet.</td></tr>'}</tbody>
        </table></div>
        <label class="field" style="margin-top:12px"><span>Add codes (one per line)</span>
          <textarea data-codes-for="${p.id}" rows="2" placeholder="CODE-ONE&#10;CODE-TWO"></textarea>
        </label>
        <button class="btn sm" type="button" data-add-codes="${p.id}">Add codes</button>
      </div>`;
    }).join('');
  }

  function bindKeys() {
    $$('[data-add-codes]', root).forEach((b) => b.addEventListener('click', async () => {
      const id = b.dataset.addCodes;
      const ta = root.querySelector(`[data-codes-for="${id}"]`);
      const codes = ta ? ta.value.trim() : '';
      if (!codes) { toast('Paste at least one code'); return; }
      b.disabled = true;
      try {
        const res = await adm('/api/admin/keys', { method: 'POST', body: { product_id: Number(id), codes } });
        toast(`Added ${res.added} code(s)`);
        await reload();
      } catch (e) {
        if (e.code !== 'unauthorized') { toast('Failed: ' + e.code); b.disabled = false; }
      }
    }));
  }

  function settingsView() {
    const r = data.settings ? data.settings.robux : null;
    if (!r) return `<div class="admCard"><div class="emptyBox">Settings unavailable.</div></div>`;
    const prices = (r.prices || []).map((p) => `<div class="priceRow" data-row>
      <input type="number" data-p-robux value="${p.robux}" min="1" placeholder="Robux" aria-label="Robux">
      <input type="number" data-p-price step="0.01" min="0.01" value="${(p.price / 100).toFixed(2)}" placeholder="USD" aria-label="Price USD">
      <label><input type="checkbox" data-p-avail ${p.available ? 'checked' : ''}> on</label>
    </div>`).join('');
    const g = (data.settings && data.settings.games) || [];
    return `<form id="setForm">
      <div class="admCard">
        <h3>Robux pricing & stock</h3>
        <div class="monoGrid">
          <label class="field"><span>Stock (blank = unlimited)</span><input id="setStock" type="number" min="0" value="${r.stock == null ? '' : esc(r.stock)}"></label>
          <label class="field"><span>Payment window in seconds (120–3600)</span><input id="setPaySecs" type="number" min="120" max="3600" value="${esc(r.pay_seconds)}"></label>
          <label class="field"><span>Price per 100 R$ in USD (custom amounts)</span><input id="setPer100" type="number" step="0.01" min="0.01" value="${(r.per100 / 100).toFixed(2)}"></label>
          <label class="field"><span>Custom min R$</span><input id="setMin" type="number" min="1" value="${esc(r.custom_min)}"></label>
          <label class="field"><span>Custom max R$</span><input id="setMax" type="number" min="1" value="${esc(r.custom_max)}"></label>
        </div>
        <label class="chk"><input type="checkbox" id="setInStock" ${r.in_stock ? 'checked' : ''}> In stock</label>
        <label class="chk"><input type="checkbox" id="setPreorder" ${r.preorder ? 'checked' : ''}> Accept pre-orders when out of stock</label>
        <h3 style="margin-top:14px">Sale</h3>
        <div class="monoGrid">
          <label class="field"><span>Sale % (0 = off, 1–50)</span><input id="setSalePct" type="number" min="0" max="50" value="${r.sale && r.sale.pct ? esc(r.sale.pct) : 0}"></label>
          <label class="field"><span>Sale duration in minutes (used when starting)</span><input id="setSaleMins" type="number" min="1" max="20160" value="60"></label>
        </div>
        ${r.sale && r.sale.ends_at ? `<div class="muted small" style="margin-bottom:8px">Current sale runs until ${esc(fmtDate(r.sale.ends_at))} (save with a new % / minutes to change, or 0% to stop).</div>` : ''}
        <h3 style="margin-top:14px">Packages (Robux → price USD)</h3>
        <div id="setPrices">${prices}</div>
        <div class="btnRow"><button class="btn" type="submit" id="setSave">Save settings</button></div>
      </div>
    </form>
    <div class="admCard">
      <h3>Game packs</h3>
      <p class="muted small" style="margin-bottom:8px">Game catalogue is seeded in <code>src/db.js</code>; prices and stock can be edited directly in SQLite (<code>game_packs</code> table). Live values:</p>
      <div style="overflow-x:auto"><table class="tbl">
        <thead><tr><th>Game</th><th>Pack</th><th>Price</th><th>Stock</th><th>Provider ref</th></tr></thead>
        <tbody>${g.map((game) => game.packs.map((p) => `<tr><td>${esc(game.name)}</td><td>${esc(p.name)}</td><td>${fmtUsd(p.price_cents)}</td><td>${p.stock == null ? '∞' : esc(p.stock)}</td><td><code>${esc(p.provider_ref || '')}</code></td></tr>`).join('')).join('')}</tbody>
      </table></div>
    </div>
    <div class="admCard">
      <h3>Provider</h3>
      <p class="muted small">Payments: <b>${esc((data.provider && data.provider.payment) || '?')}</b> · Top-up fulfilment: <b>${esc((data.provider && data.provider.topup) || '?')}</b>.<br>Change providers in <code>.env</code> (<code>PAYMENT_PROVIDER</code>, <code>TOPUP_PROVIDER</code>) and restart the server. See <code>README.md</code>.</p>
    </div>`;
  }

  function bindSettings() {
    const form = $('#setForm');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#setSave');
      const stockRaw = $('#setStock').value.trim();
      const payload = {
        stock: stockRaw === '' ? null : Number(stockRaw),
        in_stock: $('#setInStock').checked,
        preorder: $('#setPreorder').checked,
        pay_seconds: Number($('#setPaySecs').value),
        per100: Math.round(Number($('#setPer100').value) * 100),
        custom_min: Number($('#setMin').value),
        custom_max: Number($('#setMax').value),
        sale_pct: Number($('#setSalePct').value) || 0,
        sale_minutes: Number($('#setSaleMins').value) || 60,
        prices: $$('#setPrices [data-row]').map((row) => ({
          robux: Number($('[data-p-robux]', row).value),
          price_cents: Math.round(Number($('[data-p-price]', row).value) * 100),
          available: $('[data-p-avail]', row).checked,
        })).filter((p) => p.robux > 0 && p.price_cents > 0),
      };
      btn.disabled = true; btn.textContent = 'Saving…';
      try {
        await adm('/api/admin/settings', { method: 'PUT', body: payload });
        toast('Settings saved');
        await reload();
      } catch (err) {
        if (err.code !== 'unauthorized') {
          toast('Save failed: ' + err.code);
          btn.disabled = false; btn.textContent = 'Save settings';
        }
      }
    });
  }

  function renderBody() {
    const body = $('#admBody');
    if (!body) return;
    if (tab === 'orders') { body.innerHTML = ordersView(); bindOrders(); }
    else if (tab === 'chats') { body.innerHTML = chatsView(); bindChats(); const b = $('#admChatMsgs'); if (b) b.scrollTop = b.scrollHeight; }
    else if (tab === 'reviews') { body.innerHTML = reviewsView(); bindReviews(); }
    else if (tab === 'feedback') { body.innerHTML = feedbackView(); }
    else if (tab === 'keys') { body.innerHTML = keysView(); bindKeys(); }
    else if (tab === 'settings') { body.innerHTML = settingsView(); bindSettings(); }
  }

  // ── Start ──────────────────────────────────────────────────
  if (token) boot(); else renderLogin('');
})();
