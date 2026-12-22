/* Panel admin Dealer Yamaha Lampung. Semua tampilan dibangun lewat DOM (tanpa innerHTML untuk data). */
(() => {
  'use strict';

  const state = { user: null, csrf: '', products: [], categories: {}, promos: [] };
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- Pembantu DOM ---------- */
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'for') el.htmlFor = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k.startsWith('aria-') || k.startsWith('data-') || k === 'role') el.setAttribute(k, v === true ? 'true' : v);
      else if (k === 'list' || k === 'form') el.setAttribute(k, v);
      else if (k in el) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (c) => {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) c.forEach(add);
      else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    };
    kids.forEach(add);
    return el;
  }
  const SVG = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const ICONS = {
    dash: SVG('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'),
    bike: SVG('<circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17l3-7h5l2 3h3M13.5 10l-1.5-4h-3"/>'),
    tag: SVG('<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.2"/>'),
    popup: SVG('<path d="M4 5h16v11H9l-5 4z"/>'),
    sliders: SVG('<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
    user: SVG('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
    out: SVG('<path d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9"/>'),
    ext: SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),
    up: SVG('<path d="M6 15l6-6 6 6"/>'),
    down: SVG('<path d="M6 9l6 6 6-6"/>'),
    edit: SVG('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    copy: SVG('<rect x="9" y="9" width="11" height="11" rx="1"/><path d="M5 15V5h10"/>'),
    trash: SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    plus: SVG('<path d="M12 5v14M5 12h14"/>'),
    search: SVG('<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>'),
    upload: SVG('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>'),
    x: SVG('<path d="M6 6l12 12M18 6L6 18"/>'),
    menu: SVG('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    check: SVG('<path d="M5 12l5 5 9-10"/>'),
    image: SVG('<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="M21 17l-5-5-9 8"/>'),
  };
  const ic = (name) => { const s = h('span', { class: 'ic', 'aria-hidden': 'true' }); s.innerHTML = ICONS[name] || ''; return s; };

  const rupiah = (n) => 'Rp ' + new Intl.NumberFormat('id-ID').format(Number(n) || 0);
  const when = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const catName = (c) => state.categories[c] || c;
  // alamat relatif milik website (assets/...) harus dibaca dari akar situs, bukan dari /admin/
  const imgUrl = (u) => (/^assets\//.test(u || '') ? '/' + u : u);

  /* ---------- Toast & dialog ---------- */
  function toast(msg, kind) {
    let box = $('.toasts');
    if (!box) { box = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
    const t = h('div', { class: 'toast' + (kind === 'bad' ? ' bad' : '') }, msg);
    box.append(t);
    setTimeout(() => t.remove(), kind === 'bad' ? 6000 : 3200);
  }
  function confirmDialog({ title, message, confirmText = 'Ya, lanjutkan', danger = false }) {
    return new Promise((resolve) => {
      const dlg = h('dialog', { class: 'confirm', 'aria-label': title });
      const done = (v) => { dlg.close(); dlg.remove(); resolve(v); };
      dlg.append(
        h('div', { class: 'in' }, h('h2', {}, title), h('p', {}, message)),
        h('div', { class: 'foot' },
          h('button', { type: 'button', class: 'btn', onclick: () => done(false) }, 'Batal'),
          h('button', { type: 'button', class: 'btn ' + (danger ? 'btn-danger' : 'btn-primary'), onclick: () => done(true) }, confirmText)),
      );
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
      document.body.append(dlg);
      dlg.showModal();
    });
  }

  /* ---------- API ---------- */
  class ApiError extends Error { constructor(m, status, field) { super(m); this.status = status; this.field = field; } }
  async function api(method, path, body, form) {
    const opt = { method, credentials: 'same-origin', headers: {} };
    if (method !== 'GET') opt.headers['X-CSRF-Token'] = state.csrf;
    if (form) opt.body = form;
    else if (body !== undefined && body !== null) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    let r;
    try { r = await fetch('/api/admin' + path, opt); } catch { throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi internet.', 0); }
    let data = null;
    try { data = await r.json(); } catch { /* bukan JSON */ }
    if (!r.ok) {
      if (r.status === 401 && state.user) { state.user = null; renderLogin('Sesi Anda berakhir. Silakan masuk lagi.'); }
      if (r.status === 403 && data && data.code === 'must_change' && state.user && !state.user.mustChange) {
        state.user.mustChange = true; renderApp();
      }
      throw new ApiError((data && data.error) || 'Terjadi kesalahan.', r.status, data && data.field);
    }
    return data;
  }

  /* ---------- Komponen formulir ---------- */
  function mkField(name, label, control, { hint, required } = {}) {
    const err = h('p', { class: 'err', id: 'e_' + name, hidden: true });
    const wrap = h('div', { class: 'field' },
      h('label', { for: 'f_' + name }, label, required ? h('span', { class: 'req' }, 'wajib') : null),
      control, hint ? h('p', { class: 'hint' }, hint) : null, err);
    return {
      el: wrap, control,
      error(msg) { err.textContent = msg; err.hidden = false; wrap.classList.add('invalid'); control.setAttribute('aria-describedby', 'e_' + name); },
      clear() { err.hidden = true; wrap.classList.remove('invalid'); },
    };
  }
  const textField = (name, label, value, o = {}) =>
    mkField(name, label, h('input', { type: o.type || 'text', id: 'f_' + name, name, value: value ?? '', placeholder: o.placeholder, maxLength: o.max, inputMode: o.inputmode, autocomplete: o.autocomplete || 'off', list: o.list }), o);
  const areaField = (name, label, value, o = {}) =>
    mkField(name, label, h('textarea', { id: 'f_' + name, name, value: value ?? '', maxLength: o.max, rows: o.rows || 3 }), o);
  const selectField = (name, label, options, value, o = {}) => {
    const sel = h('select', { id: 'f_' + name, name }, options.map(([v, t]) => h('option', { value: v }, t)));
    sel.value = value;
    return mkField(name, label, sel, o);
  };
  function moneyField(name, label, value, o = {}) {
    const f = textField(name, label, value ? new Intl.NumberFormat('id-ID').format(value) : '', { ...o, inputmode: 'numeric' });
    f.control.addEventListener('input', () => {
      const d = f.control.value.replace(/\D/g, '').slice(0, 10);
      f.control.value = d ? new Intl.NumberFormat('id-ID').format(Number(d)) : '';
    });
    f.value = () => Number(f.control.value.replace(/\D/g, '')) || 0;
    return f;
  }
  function switchBtn(checked, onToggle, label) {
    const b = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(!!checked), 'aria-label': label });
    b.addEventListener('click', async () => {
      const next = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(next));
      if (onToggle) {
        try { await onToggle(next); } catch (e) { b.setAttribute('aria-checked', String(!next)); toast(e.message, 'bad'); }
      }
    });
    b.get = () => b.getAttribute('aria-checked') === 'true';
    return b;
  }
  function imageField({ label, value, hint, onChange }) {
    let current = value || '';
    const thumb = h('div', { class: 'thumb' });
    const input = h('input', { type: 'text', id: 'f_img_' + Math.random().toString(36).slice(2, 7), value: current, placeholder: 'Tempel alamat foto, atau unggah dari komputer', autocomplete: 'off', maxLength: 600 });
    const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', class: 'sr', tabIndex: -1 });
    const upLabel = h('span', {}, 'Unggah foto');
    const upBtn = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => file.click() }, ic('upload'), upLabel);
    const clearBtn = h('button', { type: 'button', class: 'btn btn-sm btn-quiet', onclick: () => { current = ''; input.value = ''; paint(); onChange && onChange(''); } }, 'Hapus foto');
    function paint() {
      const img = current ? h('img', { src: imgUrl(current), alt: 'Pratinjau foto' }) : null;
      if (img) img.addEventListener('error', () => thumb.replaceChildren(ic('image')));
      thumb.replaceChildren(img || ic('image'));
      clearBtn.hidden = !current;
    }
    input.addEventListener('input', () => { current = input.value.trim(); paint(); onChange && onChange(current); });
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { toast('Ukuran foto maksimal 5 MB.', 'bad'); file.value = ''; return; }
      upBtn.disabled = true; upLabel.textContent = 'Mengunggah…';
      try {
        const fd = new FormData(); fd.append('file', f);
        const r = await api('POST', '/upload', null, fd);
        current = r.url; input.value = current; paint(); onChange && onChange(current);
        toast('Foto berhasil diunggah.');
      } catch (e) { toast(e.message, 'bad'); }
      finally { upBtn.disabled = false; upLabel.textContent = 'Unggah foto'; file.value = ''; }
    });
    paint();
    const el = h('div', { class: 'field' }, h('span', { class: 'lbl' }, label),
      h('div', { class: 'imgfield' }, thumb,
        h('div', {}, input, h('div', { class: 'btns' }, upBtn, clearBtn, file), hint ? h('p', { class: 'hint' }, hint) : null)));
    return { el, get: () => current, input };
  }
  // tampilkan error dari server di kolom yang tepat
  function showFieldError(fields, e) {
    const f = e.field && fields[e.field];
    if (f && f.error) { f.error(e.message); f.control && f.control.focus && f.control.focus(); }
    else toast(e.message, 'bad');
  }

  /* ---------- Panel samping ---------- */
  function openDrawer({ title, narrow, body, footer }) {
    const prev = document.activeElement;
    const overlay = h('div', { class: 'overlay' });
    const drawer = h('section', { class: 'drawer' + (narrow ? ' narrow' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'drawer-head' }, h('h2', {}, title),
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon', 'aria-label': 'Tutup panel', onclick: close }, ic('x'))),
      body, footer);
    function onKey(e) { if (e.key === 'Escape' && !$('dialog.confirm')) close(); }
    function close() {
      overlay.remove(); drawer.remove(); document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      if (prev && prev.focus) prev.focus();
    }
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    document.body.append(overlay, drawer);
    document.body.style.overflow = 'hidden';
    setTimeout(() => { const f = drawer.querySelector('input:not([type=file]), textarea, select'); if (f) f.focus(); }, 60);
    return { close, drawer };
  }

  /* =====================  MASUK  ===================== */
  function renderLogin(message) {
    const user = h('input', { type: 'text', id: 'u', name: 'username', autocomplete: 'username', required: true, autocapitalize: 'none', spellcheck: false });
    const pass = h('input', { type: 'password', id: 'p', name: 'password', autocomplete: 'current-password', required: true });
    const msg = h('div', { class: 'notice bad', role: 'alert', hidden: !message }, message || '');
    const btn = h('button', { type: 'submit', class: 'btn btn-primary' }, 'Masuk');
    const form = h('form', { novalidate: true },
      h('h1', {}, 'Masuk ke panel admin'),
      h('p', { class: 'sub' }, 'Kelola motor, harga, promo, dan informasi dealer.'),
      msg,
      h('div', { class: 'field' }, h('label', { for: 'u' }, 'Nama pengguna'), user),
      h('div', { class: 'field' }, h('label', { for: 'p' }, 'Kata sandi'), pass),
      btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!user.value.trim() || !pass.value) { msg.textContent = 'Isi nama pengguna dan kata sandi.'; msg.hidden = false; return; }
      btn.disabled = true; btn.textContent = 'Memeriksa…'; msg.hidden = true;
      try {
        const r = await fetch('/api/admin/login', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: user.value, password: pass.value }) });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || 'Gagal masuk.');
        state.user = data.user; state.csrf = data.csrf;
        if (data.user.mustChange) location.hash = '#/akun';
        renderApp();
      } catch (err) {
        msg.textContent = err.message === 'Failed to fetch' ? 'Tidak bisa terhubung ke server.' : err.message; msg.hidden = false;
        btn.disabled = false; btn.textContent = 'Masuk'; pass.value = ''; pass.focus();
      }
    });
    $('#root').replaceChildren(h('div', { class: 'login' },
      h('div', { class: 'login-art' },
        h('img', { src: '/assets/img/logo-putih.png', alt: 'Lautan Teduh Pringsewu' }),
        h('div', {}, h('p', {}, 'Ruang kerja admin dealer'), h('small', {}, 'Perubahan yang disimpan di sini langsung tampil di website.'))),
      h('div', { class: 'login-form' }, form)));
    user.focus();
  }

  /* =====================  KERANGKA  ===================== */
  let mainEl = null;
  const NAV = [['', 'Ringkasan', 'dash'], ['produk', 'Produk', 'bike'], ['promo', 'Promo', 'tag'], ['popup', 'Popup', 'popup'], ['pengaturan', 'Pengaturan website', 'sliders'], ['akun', 'Akun', 'user']];

  function renderApp() {
    const locked = state.user.mustChange;
    const side = h('aside', { class: 'side', id: 'side' },
      h('div', { class: 'side-logo' }, h('img', { src: '/assets/img/logo-putih.png', alt: 'Lautan Teduh Pringsewu' })),
      h('nav', { class: 'nav', 'aria-label': 'Menu admin' }, NAV.map(([k, t, i]) =>
        h('a', { href: '#/' + k, 'data-route': k, 'aria-disabled': locked && k !== 'akun' ? 'true' : null }, ic(i), t))),
      h('div', { class: 'side-foot' },
        h('a', { href: '/', target: '_blank', rel: 'noopener' }, ic('ext'), 'Lihat website'),
        h('div', { class: 'side-user' }, 'Masuk sebagai', h('b', {}, state.user.username)),
        h('button', { type: 'button', onclick: logout }, ic('out'), 'Keluar')));
    const scrim = h('div', { class: 'scrim', onclick: closeSide });
    const topbar = h('div', { class: 'topbar' },
      h('button', { type: 'button', class: 'btn btn-icon', 'aria-label': 'Buka menu', onclick: () => { side.classList.add('open'); scrim.classList.add('show'); } }, ic('menu')),
      h('img', { src: '/assets/img/logo-putih.png', alt: 'Lautan Teduh' }));
    mainEl = h('main', { class: 'main', id: 'main', tabIndex: -1 });
    $('#root').replaceChildren(h('div', { class: 'app' }, side, h('div', {}, topbar, mainEl), scrim));
    route();
  }
  function closeSide() { const s = $('#side'); if (s) s.classList.remove('open'); const sc = $('.scrim'); if (sc) sc.classList.remove('show'); }
  async function logout() {
    try { await api('POST', '/logout'); } catch { /* abaikan */ }
    state.user = null; state.csrf = ''; location.hash = '';
    renderLogin();
  }

  /* =====================  ROUTER  ===================== */
  const currentRoute = () => { const m = location.hash.match(/^#\/([a-z]*)/); return m ? m[1] : ''; };
  const hashQuery = () => new URLSearchParams((location.hash.split('?')[1]) || '');
  let routeToken = 0;
  async function route() {
    if (!state.user || !mainEl) return;
    let r = currentRoute();
    if (state.user.mustChange) r = 'akun';
    const page = PAGES[r] || PAGES[''];
    document.querySelectorAll('.nav a').forEach((a) => (a.getAttribute('data-route') === (PAGES[r] ? r : '') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    closeSide();
    const token = ++routeToken;
    mainEl.replaceChildren(h('p', { class: 'boot' }, 'Memuat…'));
    try {
      const el = await page();
      if (token !== routeToken) return;
      mainEl.replaceChildren(el);
      window.scrollTo(0, 0);
    } catch (e) {
      if (token !== routeToken || e.status === 401) return;
      mainEl.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'notice bad' }, e.message), h('p', {}, h('button', { class: 'btn', type: 'button', onclick: route }, 'Coba lagi'))));
    }
  }
  window.addEventListener('hashchange', route);

  const pageHead = (title, sub, actions) =>
    h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, title), sub ? h('p', {}, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);

  /* =====================  RINGKASAN  ===================== */
  async function pageDashboard() {
    const s = await api('GET', '/summary');
    const todo = [];
    if (s.productsNoImage) todo.push(['#/produk?status=noimage', `${s.productsNoImage} produk belum punya foto`]);
    if (s.productsNoPrice) todo.push(['#/produk?status=noprice', `${s.productsNoPrice} produk harganya belum diisi`]);
    if (s.productsHidden) todo.push(['#/produk?status=hidden', `${s.productsHidden} produk sedang disembunyikan`]);
    if (!s.popup.enabled) todo.push(['#/popup', 'Popup promo sedang nonaktif']);
    const fact = (href, n, label) => h('a', { href }, h('b', {}, n), h('span', {}, label));
    return h('div', { class: 'page' },
      pageHead(`Halo, ${state.user.username}`, 'Ringkasan isi website saat ini.', [
        h('a', { class: 'btn', href: '/', target: '_blank', rel: 'noopener' }, ic('ext'), 'Lihat website'),
        h('a', { class: 'btn btn-primary', href: '#/produk?new=1' }, ic('plus'), 'Tambah produk')]),
      h('div', { class: 'facts' },
        fact('#/produk', s.productsActive, 'Produk tampil di website'),
        fact('#/produk?status=hidden', s.productsHidden, 'Produk disembunyikan'),
        fact('#/promo', s.promosActive, 'Promo aktif'),
        fact('#/popup', s.popup.enabled ? 'Aktif' : 'Mati', 'Popup saat website dibuka')),
      h('div', { class: 'twocol' },
        h('section', { class: 'block' }, h('h2', {}, 'Perlu dicek'),
          todo.length
            ? h('ul', { class: 'todo' }, todo.map(([href, t]) => h('li', {}, h('a', { href }, h('b', {}, t), h('span', {}, 'Buka')))))
            : h('ul', { class: 'todo' }, h('li', {}, h('p', { class: 'ok' }, ic('check'), 'Semua produk sudah lengkap.')))),
        h('section', { class: 'block' }, h('h2', {}, 'Aktivitas terakhir'),
          s.activity.length
            ? h('ul', { class: 'feed' }, s.activity.map((a) => h('li', {}, h('span', { class: 'who' }, a.username), ' ', a.action.toLowerCase(), a.detail ? `: ${a.detail}` : '', h('time', { dateTime: a.at }, when(a.at)))))
            : h('p', { class: 'empty' }, 'Belum ada aktivitas.'))));
  }

  /* =====================  PRODUK  ===================== */
  const pf = { q: '', cat: 'all', status: 'all' };
  let renderProductList = null;

  async function pageProducts() {
    const data = await api('GET', '/products');
    state.products = data.items; state.categories = data.categories;
    const qs = hashQuery();
    if (qs.get('status')) pf.status = qs.get('status');
    const wantNew = qs.get('new') === '1';
    if (qs.has('status') || qs.has('new')) history.replaceState(null, '', '#/produk');

    const search = h('input', { type: 'search', placeholder: 'Cari nama atau model motor', value: pf.q, 'aria-label': 'Cari produk', autocomplete: 'off' });
    const catSel = h('select', { 'aria-label': 'Filter kategori' }, Object.entries(state.categories).map(([k, v]) => h('option', { value: k }, k === 'all' ? 'Semua kategori' : v)));
    const stSel = h('select', { 'aria-label': 'Filter status' },
      [['all', 'Semua status'], ['active', 'Tampil di website'], ['hidden', 'Disembunyikan'], ['noimage', 'Belum ada foto'], ['noprice', 'Harga belum diisi']].map(([v, t]) => h('option', { value: v }, t)));
    catSel.value = pf.cat; stSel.value = pf.status;
    const count = h('p', { class: 'count', 'aria-live': 'polite' });
    const list = h('ul', { class: 'plist' });

    const matches = (p) => {
      if (pf.cat !== 'all' && p.category !== pf.cat) return false;
      if (pf.status === 'active' && !p.active) return false;
      if (pf.status === 'hidden' && p.active) return false;
      if (pf.status === 'noimage' && p.image) return false;
      if (pf.status === 'noprice' && p.price) return false;
      const q = pf.q.trim().toLowerCase();
      return !q || (p.name + ' ' + p.series).toLowerCase().includes(q);
    };

    renderProductList = function () {
      const rows = state.products.filter(matches);
      count.textContent = `${rows.length} dari ${state.products.length} produk`;
      const canMove = !pf.q.trim();
      list.replaceChildren(
        h('li', { class: 'prow head', 'aria-hidden': 'true' }, h('span', {}, 'Foto'), h('span', {}, 'Nama'), h('span', {}, 'Kategori'), h('span', {}, 'Harga'), h('span', {}, 'Tampil'), h('span', {}, 'Urutan'), h('span', {})),
        ...(rows.length ? rows.map((p, i) => productRow(p, i, rows, canMove))
          : [h('li', { class: 'empty' }, 'Tidak ada produk yang cocok dengan filter ini.')]));
    };
    search.addEventListener('input', () => { pf.q = search.value; renderProductList(); });
    catSel.addEventListener('change', () => { pf.cat = catSel.value; renderProductList(); });
    stSel.addEventListener('change', () => { pf.status = stSel.value; renderProductList(); });
    renderProductList();
    if (wantNew) setTimeout(() => openProductDrawer(null), 50);

    return h('div', { class: 'page' },
      pageHead('Produk', 'Motor yang tampil di halaman Produk website. Perubahan langsung berlaku setelah disimpan.',
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openProductDrawer(null) }, ic('plus'), 'Tambah produk')),
      h('div', { class: 'toolbar' }, h('div', { class: 'search' }, ic('search'), search), catSel, stSel),
      count, list);
  }

  function productRow(p, idx, rows, canMove) {
    const thumb = h('div', { class: 'thumb-sm' });
    if (p.image) { const im = h('img', { src: imgUrl(p.image), alt: '', loading: 'lazy' }); im.addEventListener('error', () => thumb.replaceChildren(ic('image'))); thumb.append(im); } else thumb.append(ic('image'));
    return h('li', { class: 'prow' + (p.active ? '' : ' off') },
      thumb,
      h('div', { class: 'pname' }, h('b', {}, p.name), h('small', {}, p.series || ' '),
        h('span', { class: 'm' }, `${catName(p.category)}, ${p.price ? rupiah(p.price) : 'harga belum diisi'}`)),
      h('div', { class: 'c-cat' }, h('span', { class: 'pill' }, catName(p.category))),
      h('div', { class: 'c-price price' + (p.price ? '' : ' zero') }, p.price ? rupiah(p.price) : 'Belum diisi'),
      h('div', { class: 'c-sw' }, switchBtn(p.active, async (v) => {
        const r = await api('PATCH', `/products/${p.id}/active`, { active: v });
        Object.assign(p, r); renderProductList();
      }, `Tampilkan ${p.name} di website`)),
      h('div', { class: 'order' },
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Naikkan ${p.name}`, disabled: !canMove || idx === 0, title: canMove ? 'Naikkan' : 'Kosongkan pencarian untuk mengubah urutan', onclick: () => moveProduct(p, rows, -1) }, ic('up')),
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Turunkan ${p.name}`, disabled: !canMove || idx === rows.length - 1, title: canMove ? 'Turunkan' : 'Kosongkan pencarian untuk mengubah urutan', onclick: () => moveProduct(p, rows, 1) }, ic('down'))),
      h('div', { class: 'acts' },
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Ubah ${p.name}`, title: 'Ubah', onclick: () => openProductDrawer(p) }, ic('edit')),
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Duplikat ${p.name}`, title: 'Duplikat (disembunyikan dulu)', onclick: () => duplicateProduct(p) }, ic('copy')),
        h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Hapus ${p.name}`, title: 'Hapus', onclick: () => deleteProduct(p) }, ic('trash'))));
  }

  async function moveProduct(p, rows, dir) {
    const other = rows[rows.indexOf(p) + dir];
    if (!other) return;
    const before = state.products.slice();
    const ids = state.products.map((x) => x.id);
    const a = ids.indexOf(p.id), b = ids.indexOf(other.id);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    state.products = ids.map((id) => before.find((x) => x.id === id));
    renderProductList();
    try { await api('POST', '/products/reorder', { ids }); }
    catch (e) { state.products = before; renderProductList(); toast(e.message, 'bad'); }
  }
  async function duplicateProduct(p) {
    try {
      const n = await api('POST', `/products/${p.id}/duplicate`);
      const i = state.products.findIndex((x) => x.id === p.id);
      state.products.splice(i + 1, 0, n); renderProductList();
      toast('Produk diduplikat dan disembunyikan. Ubah lalu aktifkan bila sudah siap.');
      openProductDrawer(n);
    } catch (e) { toast(e.message, 'bad'); }
  }
  async function deleteProduct(p) {
    const ok = await confirmDialog({ title: `Hapus ${p.name}?`, message: 'Motor ini dihapus permanen dari website dan database. Jika hanya ingin menyembunyikan sementara, matikan tombol Tampil.', confirmText: 'Hapus produk', danger: true });
    if (!ok) return;
    try { await api('DELETE', `/products/${p.id}`); state.products = state.products.filter((x) => x.id !== p.id); renderProductList(); toast('Produk dihapus.'); }
    catch (e) { toast(e.message, 'bad'); }
  }

  // Editor pilihan warna: tiap warna punya kode warna, nama, dan foto motor (opsional)
  function colorsField(initial) {
    const list = h('div', { class: 'colors-list' });
    const err = h('p', { class: 'err', hidden: true, role: 'alert' });
    const empty = h('p', { class: 'hint colors-empty' }, 'Belum ada pilihan warna. Tombol "Pilih Warna" di website akan memberi catatan untuk bertanya via WhatsApp.');
    const rows = [];
    const addBtn = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => add() }, ic('plus'), 'Tambah warna');
    function refresh() { empty.hidden = rows.length > 0; addBtn.disabled = rows.length >= 12; }
    function add(c = {}) {
      const hex = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(c.hex || '') ? c.hex : '#999999', 'aria-label': 'Kode warna', class: 'color-pick' });
      const name = h('input', { type: 'text', value: c.name || '', placeholder: 'Nama warna, contoh: Dull Blue', maxLength: 30, 'aria-label': 'Nama warna', autocomplete: 'off' });
      const img = imageField({ label: 'Foto motor untuk warna ini (opsional)', value: c.image || '', hint: 'Foto ini muncul saat pembeli memilih warna tersebut.' });
      const row = { hex, name, img };
      row.el = h('div', { class: 'color-row' },
        h('div', { class: 'color-top' }, hex, name,
          h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': 'Hapus warna ini', onclick: () => { rows.splice(rows.indexOf(row), 1); row.el.remove(); refresh(); } }, ic('trash'))),
        img.el);
      rows.push(row); list.append(row.el); refresh();
    }
    (initial || []).forEach(add);
    refresh();
    const el = h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Pilihan warna'), list, empty, h('div', {}, addBtn), err);
    return {
      el, control: addBtn,
      get: () => rows.map((r) => ({ name: r.name.value.trim(), hex: r.hex.value, image: r.img.get() })),
      clear() { err.hidden = true; }, error(m) { err.textContent = m; err.hidden = false; },
    };
  }

  function openProductDrawer(p) {
    const isNew = !p;
    const cur = p || { name: '', series: '', category: 'maxi', cc: '', price: 0, badge: '', priceLabel: '', image: '', url: '', desc: '', colors: [], active: true };
    const seriesList = h('datalist', { id: 'seriesList' }, [...new Set(state.products.map((x) => x.series).filter(Boolean))].sort().map((s) => h('option', { value: s })));
    const F = {};
    F.name = textField('name', 'Nama motor', cur.name, { max: 80, required: true });
    F.series = textField('series', 'Model induk', cur.series, { max: 40, list: 'seriesList', hint: 'Dipakai untuk menghitung jumlah model, misalnya NMAX.' });
    F.category = selectField('category', 'Kategori', Object.entries(state.categories).filter(([k]) => k !== 'all'), cur.category, { required: true });
    F.cc = textField('cc', 'Mesin (cc)', cur.cc, { inputmode: 'numeric', max: 5, required: true });
    F.price = moneyField('price', 'Harga (Rp)', cur.price, { required: true, hint: 'Isi harga OTR Lampung.' });
    const stdLabels = [['', 'Harga OTR Lampung'], ['Harga OTR Lampung mulai dari', 'Harga OTR Lampung mulai dari']];
    if (cur.priceLabel && !stdLabels.some(([v]) => v === cur.priceLabel)) stdLabels.push([cur.priceLabel, cur.priceLabel]);
    F.priceLabel = selectField('priceLabel', 'Keterangan harga', stdLabels, cur.priceLabel);
    F.badge = textField('badge', 'Label khusus', cur.badge, { max: 30, placeholder: 'Contoh: Baru, 70th Livery', hint: 'Tampil di pojok foto. Kosongkan bila tidak perlu.' });
    F.url = textField('url', 'Link situs resmi Yamaha', cur.url, { type: 'url', max: 300, placeholder: 'https://www.yamaha-motor.co.id/product/…' });
    F.desc = areaField('desc', 'Deskripsi singkat', cur.desc, { max: 400, rows: 4 });
    F.colors = colorsField(cur.colors);
    const img = imageField({ label: 'Foto motor', value: cur.image, hint: 'Foto motor tampak samping dengan latar transparan atau putih terlihat paling rapi.', onChange: updatePreview });
    const activeSw = switchBtn(cur.active, null, 'Tampilkan di website');

    // pratinjau kartu seperti di website
    const pvMedia = h('div', { class: 'pv-media' }), pvBadge = h('span', { class: 'pv-badge' }), pvCc = h('span', { class: 'pv-cc' });
    const pvCat = h('span', { class: 'pv-cat' }), pvName = h('h3', { class: 'pv-name' }), pvLabel = h('small', {}), pvPrice = h('b', {});
    const preview = h('div', { class: 'pv' }, pvMedia, h('div', { class: 'pv-body' }, pvCat, pvName, h('div', { class: 'pv-price' }, pvLabel, pvPrice)));
    pvMedia.append(pvBadge, pvCc);
    function updatePreview() {
      const src = img.get();
      const im = src ? h('img', { src: imgUrl(src), alt: '' }) : h('span', { class: 'none' }, 'Belum ada foto. Website akan menampilkan ilustrasi motor.');
      if (src) im.addEventListener('error', () => { im.replaceWith(h('span', { class: 'none' }, 'Foto tidak bisa dimuat. Periksa alamatnya.')); });
      pvMedia.replaceChildren(pvBadge, pvCc, im);
      pvBadge.textContent = F.badge.control.value.trim(); pvBadge.hidden = !pvBadge.textContent;
      pvCc.textContent = (F.cc.control.value || 0) + ' cc';
      pvCat.textContent = catName(F.category.control.value);
      pvName.textContent = F.name.control.value.trim() || 'Nama motor';
      pvLabel.textContent = F.priceLabel.control.value || 'Harga OTR Lampung';
      pvPrice.textContent = rupiah(F.price.value());
    }
    ['name', 'cc', 'price', 'priceLabel', 'badge', 'category'].forEach((k) => { F[k].control.addEventListener('input', updatePreview); F[k].control.addEventListener('change', updatePreview); });

    const saveBtn = h('button', { type: 'button', class: 'btn btn-primary' }, isNew ? 'Simpan produk' : 'Simpan perubahan');
    const body = h('div', { class: 'drawer-body' },
      h('div', { class: 'stack' }, seriesList, F.name.el, h('div', { class: 'grid2' }, F.series.el, F.category.el), h('div', { class: 'grid2' }, F.cc.el, F.price.el), F.priceLabel.el,
        img.el, F.colors.el, h('div', { class: 'grid2' }, F.badge.el, F.url.el), F.desc.el,
        h('div', { class: 'switch-row' }, activeSw, h('span', {}, 'Tampilkan di website'))),
      h('div', { class: 'preview-col' }, h('span', { class: 'lbl' }, 'Pratinjau kartu di website'), preview));
    const dr = openDrawer({ title: isNew ? 'Tambah produk' : `Ubah ${cur.name}`, body, footer: h('div', { class: 'drawer-foot' }, h('button', { type: 'button', class: 'btn', onclick: () => dr.close() }, 'Batal'), saveBtn) });
    updatePreview();

    saveBtn.addEventListener('click', async () => {
      Object.values(F).forEach((f) => f.clear());
      if (!F.name.control.value.trim()) { F.name.error('Nama motor wajib diisi.'); F.name.control.focus(); return; }
      const payload = {
        name: F.name.control.value, series: F.series.control.value, category: F.category.control.value, cc: F.cc.control.value || 0,
        price: F.price.value(), priceLabel: F.priceLabel.control.value, badge: F.badge.control.value, url: F.url.control.value,
        desc: F.desc.control.value, image: img.get(), colors: F.colors.get(), active: activeSw.get(),
      };
      saveBtn.disabled = true; saveBtn.textContent = 'Menyimpan…';
      try {
        const saved = isNew ? await api('POST', '/products', payload) : await api('PUT', `/products/${p.id}`, payload);
        if (isNew) state.products.push(saved);
        else Object.assign(p, saved);
        if (renderProductList) renderProductList();
        dr.close(); toast(isNew ? 'Produk ditambahkan.' : 'Perubahan disimpan.');
      } catch (e) {
        saveBtn.disabled = false; saveBtn.textContent = isNew ? 'Simpan produk' : 'Simpan perubahan';
        showFieldError(F, e);
      }
    });
  }

  /* =====================  PROMO  ===================== */
  const PROMO_ICONS = [['fa-hand-holding-dollar', 'Kredit / uang muka'], ['fa-sack-dollar', 'Cashback'], ['fa-percent', 'Diskon'], ['fa-screwdriver-wrench', 'Service'], ['fa-flag-checkered', 'Event'], ['fa-gift', 'Hadiah'], ['fa-motorcycle', 'Motor'], ['fa-tag', 'Harga spesial'], ['fa-star', 'Unggulan'], ['fa-bolt', 'Cepat'], ['fa-shield-halved', 'Garansi'], ['fa-calendar-check', 'Jadwal']];
  let renderPromoList = null;

  async function pagePromos() {
    state.promos = (await api('GET', '/promos')).items;
    const list = h('ul', { class: 'plist' });
    renderPromoList = function () {
      list.replaceChildren(
        h('li', { class: 'prow simple head', 'aria-hidden': 'true' }, h('span', {}, 'Promo'), h('span', {}, 'Tampil'), h('span', {}, 'Urutan'), h('span', {})),
        ...(state.promos.length ? state.promos.map((p, i) => h('li', { class: 'prow simple' + (p.active ? '' : ' off') },
          h('div', { class: 'pname' }, h('b', {}, p.title), h('small', {}, p.label || ' ')),
          h('div', { class: 'c-sw' }, switchBtn(p.active, async (v) => { Object.assign(p, await api('PATCH', `/promos/${p.id}/active`, { active: v })); renderPromoList(); }, `Tampilkan promo ${p.title}`)),
          h('div', { class: 'order' },
            h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Naikkan ${p.title}`, disabled: i === 0, onclick: () => movePromo(i, -1) }, ic('up')),
            h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Turunkan ${p.title}`, disabled: i === state.promos.length - 1, onclick: () => movePromo(i, 1) }, ic('down'))),
          h('div', { class: 'acts' },
            h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Ubah ${p.title}`, title: 'Ubah', onclick: () => openPromoDrawer(p) }, ic('edit')),
            h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Hapus ${p.title}`, title: 'Hapus', onclick: () => deletePromo(p) }, ic('trash')))))
          : [h('li', { class: 'empty' }, 'Belum ada promo. Tambahkan promo pertama Anda.')]));
    };
    renderPromoList();
    return h('div', { class: 'page' },
      pageHead('Promo', 'Banner promo yang berputar otomatis di website.', h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openPromoDrawer(null) }, ic('plus'), 'Tambah promo')),
      list);
  }
  async function movePromo(i, dir) {
    const before = state.promos.slice();
    const j = i + dir;
    if (j < 0 || j >= before.length) return;
    [state.promos[i], state.promos[j]] = [state.promos[j], state.promos[i]];
    renderPromoList();
    try { await api('POST', '/promos/reorder', { ids: state.promos.map((p) => p.id) }); }
    catch (e) { state.promos = before; renderPromoList(); toast(e.message, 'bad'); }
  }
  async function deletePromo(p) {
    const ok = await confirmDialog({ title: `Hapus promo "${p.title}"?`, message: 'Promo ini dihapus permanen. Untuk menyembunyikan sementara, matikan tombol Tampil.', confirmText: 'Hapus promo', danger: true });
    if (!ok) return;
    try { await api('DELETE', `/promos/${p.id}`); state.promos = state.promos.filter((x) => x.id !== p.id); renderPromoList(); toast('Promo dihapus.'); }
    catch (e) { toast(e.message, 'bad'); }
  }
  function openPromoDrawer(p) {
    const isNew = !p;
    const cur = p || { label: '', title: '', desc: '', cta: '', message: '', icon: 'fa-gift', image: '', active: true };
    const F = {};
    F.label = textField('label', 'Label promo', cur.label, { max: 40, placeholder: 'Contoh: Promo Kredit' });
    F.title = textField('title', 'Judul promo', cur.title, { max: 100, required: true });
    F.desc = areaField('desc', 'Deskripsi', cur.desc, { max: 300 });
    F.cta = textField('cta', 'Teks tombol', cur.cta, { max: 40, placeholder: 'Contoh: Tanya Simulasi Kredit' });
    F.message = areaField('message', 'Pesan WhatsApp saat tombol diklik', cur.message, { max: 300, rows: 2 });
    F.icon = selectField('icon', 'Ikon', PROMO_ICONS, cur.icon);
    const img = imageField({ label: 'Gambar banner (opsional)', value: cur.image, hint: 'Rasio sekitar 21:9. Jika diisi, teks promo tetap tampil di atas gambar.' });
    const sw = switchBtn(cur.active, null, 'Tampilkan promo');
    const save = h('button', { type: 'button', class: 'btn btn-primary' }, isNew ? 'Simpan promo' : 'Simpan perubahan');
    const dr = openDrawer({ title: isNew ? 'Tambah promo' : 'Ubah promo', narrow: true,
      body: h('div', { class: 'drawer-body' }, h('div', { class: 'stack' }, F.label.el, F.title.el, F.desc.el, F.cta.el, F.message.el, F.icon.el, img.el, h('div', { class: 'switch-row' }, sw, h('span', {}, 'Tampilkan di website')))),
      footer: h('div', { class: 'drawer-foot' }, h('button', { type: 'button', class: 'btn', onclick: () => dr.close() }, 'Batal'), save) });
    save.addEventListener('click', async () => {
      Object.values(F).forEach((f) => f.clear());
      const payload = { label: F.label.control.value, title: F.title.control.value, desc: F.desc.control.value, cta: F.cta.control.value, message: F.message.control.value, icon: F.icon.control.value, image: img.get(), active: sw.get() };
      save.disabled = true;
      try {
        const saved = isNew ? await api('POST', '/promos', payload) : await api('PUT', `/promos/${p.id}`, payload);
        if (isNew) state.promos.push(saved); else Object.assign(p, saved);
        renderPromoList(); dr.close(); toast(isNew ? 'Promo ditambahkan.' : 'Perubahan disimpan.');
      } catch (e) { save.disabled = false; showFieldError(F, e); }
    });
  }

  /* =====================  POPUP  ===================== */
  async function pagePopup() {
    const cur = await api('GET', '/popup');
    const F = {};
    const enabled = switchBtn(cur.enabled, null, 'Aktifkan popup');
    F.label = textField('label', 'Label', cur.label, { max: 40, placeholder: 'Contoh: Promo Spesial' });
    F.title = textField('title', 'Judul', cur.title, { max: 100, required: true });
    F.desc = areaField('desc', 'Isi pesan', cur.desc, { max: 400, rows: 4 });
    F.ctaText = textField('ctaText', 'Teks tombol', cur.ctaText, { max: 40, required: true });
    F.ctaMessage = areaField('ctaMessage', 'Pesan WhatsApp saat tombol diklik', cur.ctaMessage, { max: 300, rows: 2 });
    F.delayMs = textField('delayMs', 'Muncul setelah (milidetik)', cur.delayMs ?? 1200, { inputmode: 'numeric', max: 5, hint: '1000 milidetik sama dengan 1 detik.' });
    const img = imageField({ label: 'Gambar popup (opsional)', value: cur.image, onChange: paint });
    const reshow = h('input', { type: 'checkbox', id: 'reshow' });
    const pvMedia = h('div', { class: 'pv-media' }), pvTag = h('span', { class: 'tag' }), pvTitle = h('h3', { class: 'pv-name' }), pvDesc = h('p', {}), pvCta = h('div', { class: 'cta' });
    const preview = h('div', { class: 'pv pv-popup' }, pvMedia, h('div', { class: 'pv-body' }, pvTag, pvTitle, pvDesc, pvCta));
    function paint() {
      const src = img.get();
      pvMedia.replaceChildren(src ? h('img', { src: imgUrl(src), alt: '' }) : h('span', { class: 'none' }, 'Tanpa gambar'));
      pvTag.textContent = F.label.control.value.trim(); pvTag.hidden = !pvTag.textContent;
      pvTitle.textContent = F.title.control.value || 'Judul popup';
      pvDesc.textContent = F.desc.control.value;
      pvCta.textContent = F.ctaText.control.value || 'Tombol';
    }
    ['label', 'title', 'desc', 'ctaText'].forEach((k) => F[k].control.addEventListener('input', paint));
    paint();
    const save = h('button', { type: 'button', class: 'btn btn-primary' }, 'Simpan popup');
    save.addEventListener('click', async () => {
      Object.values(F).forEach((f) => f.clear());
      save.disabled = true;
      try {
        await api('PUT', '/popup', { enabled: enabled.get(), label: F.label.control.value, title: F.title.control.value, desc: F.desc.control.value, ctaText: F.ctaText.control.value, ctaMessage: F.ctaMessage.control.value, delayMs: F.delayMs.control.value, image: img.get(), reshow: reshow.checked });
        reshow.checked = false; toast('Popup disimpan.');
      } catch (e) { showFieldError(F, e); }
      save.disabled = false;
    });
    return h('div', { class: 'page' },
      pageHead('Popup', 'Pesan yang muncul saat pengunjung membuka website.'),
      h('div', { class: 'formgrid' },
        h('div', { class: 'section' }, h('div', { class: 'body stack' },
          h('div', { class: 'switch-row' }, enabled, h('span', {}, 'Tampilkan popup di website')),
          F.label.el, F.title.el, F.desc.el, F.ctaText.el, F.ctaMessage.el, F.delayMs.el, img.el,
          h('div', { class: 'field' }, h('div', { class: 'switch-row' }, reshow, h('label', { for: 'reshow' }, 'Tampilkan ulang ke pengunjung yang sudah menutupnya')),
            h('p', { class: 'hint' }, 'Centang saat isi popup diganti, supaya semua pengunjung melihatnya lagi.')),
          h('div', {}, save))),
        h('div', { class: 'preview-col' }, h('span', { class: 'lbl' }, 'Pratinjau popup'), preview)));
  }

  /* =====================  PENGATURAN  ===================== */
  async function pageSettings() {
    const s = await api('GET', '/site');
    const F = {};
    F.name = textField('name', 'Nama dealer', s.name, { max: 80, required: true });
    F.tagline = textField('tagline', 'Tagline', s.tagline, { max: 80 });
    F.whatsapp = textField('whatsapp', 'Nomor WhatsApp sales', s.whatsapp, { inputmode: 'tel', max: 20, required: true, hint: 'Boleh ditulis 0812… atau 62812…. Dipakai di semua tombol WhatsApp.' });
    F.phoneDisplay = textField('phoneDisplay', 'Nomor yang ditampilkan', s.phoneDisplay, { max: 30, required: true, placeholder: '0812-6479-9451' });
    F.waDefaultMessage = areaField('waDefaultMessage', 'Pesan WhatsApp bawaan', s.waDefaultMessage, { max: 300, rows: 2 });
    F.address = textField('address', 'Alamat', s.address, { max: 200, required: true });
    F.mapsQuery = textField('mapsQuery', 'Kata pencarian Google Maps', s.mapsQuery, { max: 200, required: true, hint: 'Nama dealer dan kota, atau alamat lengkap, agar peta menunjuk lokasi yang benar.' });
    const hoursBox = h('div', { class: 'stack' });
    let hours = (s.hours || []).map((x) => ({ ...x }));
    function paintHours() {
      hoursBox.replaceChildren(...[
        ...hours.map((r, i) => h('div', { class: 'hours-row' },
          h('input', { type: 'text', value: r.day, maxLength: 40, 'aria-label': `Hari baris ${i + 1}`, placeholder: 'Senin – Sabtu', onchange: (e) => { r.day = e.target.value; }, oninput: (e) => { r.day = e.target.value; } }),
          h('input', { type: 'text', value: r.time, maxLength: 40, 'aria-label': `Jam baris ${i + 1}`, placeholder: '08.00 – 17.00 WIB', oninput: (e) => { r.time = e.target.value; } }),
          h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Hapus baris ${i + 1}`, onclick: () => { hours.splice(i, 1); paintHours(); } }, ic('trash')))),
        hours.length < 7 ? h('div', {}, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { hours.push({ day: '', time: '' }); paintHours(); } }, ic('plus'), 'Tambah baris')) : null].filter(Boolean));
    }
    paintHours();
    const so = s.social || {};
    F.instagram = textField('instagram', 'Instagram', so.instagram === '#' ? '' : so.instagram, { type: 'url', placeholder: 'https://instagram.com/…' });
    F.facebook = textField('facebook', 'Facebook', so.facebook === '#' ? '' : so.facebook, { type: 'url', placeholder: 'https://facebook.com/…' });
    F.tiktok = textField('tiktok', 'TikTok', so.tiktok === '#' ? '' : so.tiktok, { type: 'url', placeholder: 'https://tiktok.com/@…' });
    F.youtube = textField('youtube', 'YouTube', so.youtube === '#' ? '' : so.youtube, { type: 'url', placeholder: 'https://youtube.com/@…' });
    const wb = s.waBubble || { enabled: true, title: '', text: '' };
    const wbOn = switchBtn(wb.enabled, null, 'Tampilkan gelembung chat');
    F.waBubbleTitle = textField('waBubbleTitle', 'Judul gelembung', wb.title, { max: 40, placeholder: 'Promo Bulan Ini' });
    F.waBubbleText = textField('waBubbleText', 'Isi gelembung', wb.text, { max: 90, placeholder: 'Hubungi Sales Counter, chat sekarang' });
    const bTitle = h('strong', {}), bText = h('span', {});
    const bubblePv = h('div', { class: 'wa-pv' }, h('div', { class: 'wa-pv-card' }, bTitle, bText), h('span', { class: 'wa-pv-btn', 'aria-hidden': 'true' }));
    const paintBubble = () => { bTitle.textContent = '\u{1F525} ' + (F.waBubbleTitle.control.value || 'Judul'); bText.textContent = F.waBubbleText.control.value; };
    F.waBubbleTitle.control.addEventListener('input', paintBubble); F.waBubbleText.control.addEventListener('input', paintBubble); paintBubble();
    // ---- Penawaran & keunggulan (checklist) ----
    const of = s.offer || {};
    const offOn = switchBtn(of.enabled !== false, null, 'Tampilkan blok penawaran');
    F.offerEyebrow = textField('offerEyebrow', 'Label kecil di atas judul', of.eyebrow, { max: 40, placeholder: 'Pembelian Mudah' });
    F.offerL1 = textField('offerL1', 'Judul baris 1 (kecil)', (of.headline || [])[0], { max: 40, placeholder: 'MELAYANI PEMBELIAN' });
    F.offerL2 = textField('offerL2', 'Judul baris 2 (paling besar, warna emas)', (of.headline || [])[1], { max: 40, placeholder: 'CASH DAN KREDIT' });
    F.offerL3 = textField('offerL3', 'Judul baris 3', (of.headline || [])[2], { max: 40, placeholder: 'DENGAN HARGA TERBAIK' });
    F.offerCta = textField('offerCta', 'Teks tombol', of.ctaText, { max: 40 });
    F.offerCtaMsg = areaField('offerCtaMsg', 'Pesan WhatsApp saat tombol diklik', of.ctaMessage, { max: 300, rows: 2 });
    let items = (of.items || []).slice();
    const itemsBox = h('div', { class: 'stack' });
    const itemsErr = h('p', { class: 'err', id: 'e_offerItems', hidden: true });
    F.offerItems = { control: itemsBox, clear() { itemsErr.hidden = true; }, error(m) { itemsErr.textContent = m; itemsErr.hidden = false; } };
    function paintItems() {
      itemsBox.replaceChildren(...[
        ...items.map((t, i) => h('div', { class: 'item-row' },
          h('span', { class: 'item-tick', 'aria-hidden': 'true' }, ic('check')),
          h('input', { type: 'text', value: t, maxLength: 90, 'aria-label': `Poin ${i + 1}`, oninput: (e) => { items[i] = e.target.value; } }),
          h('button', { type: 'button', class: 'btn btn-quiet btn-icon btn-sm', 'aria-label': `Hapus poin ${i + 1}`, onclick: () => { items.splice(i, 1); paintItems(); } }, ic('trash')))),
        items.length < 8 ? h('div', {}, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { items.push(''); paintItems(); const ins = itemsBox.querySelectorAll('input'); ins[ins.length - 1].focus(); } }, ic('plus'), 'Tambah poin')) : null,
      ].filter(Boolean));
    }
    paintItems();

    // ---- Galeri foto ----
    const gal = [0, 1, 2].map((i) => ({ image: '', title: '', caption: '', ...((s.gallery || [])[i] || {}) }));
    const galBlocks = gal.map((g, i) => {
      const gi = imageField({ label: i === 0 ? 'Foto 1 (besar, sebaiknya foto tegak)' : `Foto ${i + 1}`, value: g.image });
      const gt = h('input', { type: 'text', value: g.title, maxLength: 60, placeholder: 'Judul foto', 'aria-label': `Judul foto ${i + 1}` });
      const gc = h('input', { type: 'text', value: g.caption, maxLength: 100, placeholder: 'Keterangan singkat', 'aria-label': `Keterangan foto ${i + 1}` });
      return { gi, gt, gc, el: h('div', { class: 'gal-admin' }, gi.el, h('div', { class: 'grid2' }, h('div', { class: 'field' }, gt), h('div', { class: 'field' }, gc))) };
    });
    const hero = imageField({ label: 'Foto utama di bagian atas website', value: s.heroImage, hint: 'Foto showroom, rasio 4:3 paling pas.' });
    const about = imageField({ label: 'Foto di bagian Tentang kami (opsional)', value: s.aboutImage });
    const save = h('button', { type: 'button', class: 'btn btn-primary' }, 'Simpan perubahan');
    const status = h('span', { class: 'hint' });
    save.addEventListener('click', async () => {
      Object.values(F).forEach((f) => f.clear());
      save.disabled = true; status.textContent = 'Menyimpan…';
      try {
        const saved = await api('PUT', '/site', {
          name: F.name.control.value, tagline: F.tagline.control.value, whatsapp: F.whatsapp.control.value, phoneDisplay: F.phoneDisplay.control.value,
          waDefaultMessage: F.waDefaultMessage.control.value, address: F.address.control.value, mapsQuery: F.mapsQuery.control.value,
          hours: hours.filter((x) => x.day.trim() || x.time.trim()),
          social: { instagram: F.instagram.control.value, facebook: F.facebook.control.value, tiktok: F.tiktok.control.value, youtube: F.youtube.control.value },
          waBubble: { enabled: wbOn.get(), title: F.waBubbleTitle.control.value, text: F.waBubbleText.control.value },
          offer: { enabled: offOn.get(), eyebrow: F.offerEyebrow.control.value, headline: [F.offerL1.control.value, F.offerL2.control.value, F.offerL3.control.value], items: items.map((t) => t.trim()).filter(Boolean), ctaText: F.offerCta.control.value, ctaMessage: F.offerCtaMsg.control.value },
          gallery: galBlocks.map((b) => ({ image: b.gi.get(), title: b.gt.value, caption: b.gc.value })).filter((x) => x.image),
          heroImage: hero.get(), aboutImage: about.get(),
        });
        F.whatsapp.control.value = saved.whatsapp;
        status.textContent = ''; toast('Pengaturan disimpan.');
      } catch (e) { status.textContent = ''; showFieldError(F, e); }
      save.disabled = false;
    });
    const sec = (title, sub, ...kids) => h('section', { class: 'section' }, h('header', {}, h('h2', {}, title), sub ? h('p', {}, sub) : null), h('div', { class: 'body stack' }, kids));
    return h('div', { class: 'page' },
      pageHead('Pengaturan website', 'Identitas, kontak, lokasi, dan foto utama.'),
      sec('Identitas', null, h('div', { class: 'grid2' }, F.name.el, F.tagline.el)),
      sec('Kontak', 'Nomor ini dipakai di tombol WhatsApp seluruh website.', h('div', { class: 'grid2' }, F.whatsapp.el, F.phoneDisplay.el), F.waDefaultMessage.el),
      sec('Lokasi dan jam buka', null, F.address.el, F.mapsQuery.el, h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Jam operasional'), hoursBox)),
      sec('Gelembung chat WhatsApp', 'Pesan kecil di samping tombol WhatsApp melayang. Pengunjung bisa menutupnya; muncul lagi saat membuka website di sesi berikutnya.', h('div', { class: 'switch-row' }, wbOn, h('span', {}, 'Tampilkan gelembung di website')), h('div', { class: 'grid2' }, F.waBubbleTitle.el, F.waBubbleText.el), bubblePv),
      sec('Penawaran dan keunggulan pembelian', 'Blok besar dengan tanda centang ✓ tepat di bawah bagian atas website.',
        h('div', { class: 'switch-row' }, offOn, h('span', {}, 'Tampilkan blok penawaran di website')),
        F.offerEyebrow.el, h('div', { class: 'grid3' }, F.offerL1.el, F.offerL2.el, F.offerL3.el),
        h('div', { class: 'field' }, h('span', { class: 'lbl' }, 'Poin keunggulan (tampil dengan tanda centang)'), itemsBox, itemsErr),
        h('div', { class: 'grid2' }, F.offerCta.el, F.offerCtaMsg.el)),
      sec('Galeri showroom dan bengkel', 'Tiga foto di bagian Showroom dan Bengkel Kami. Kosongkan foto untuk menyembunyikan galeri.', ...galBlocks.map((b) => b.el)),
      sec('Media sosial', 'Kosongkan bila belum punya. Tautan kosong tidak diklik ke mana-mana.', h('div', { class: 'grid2' }, F.instagram.el, F.facebook.el, F.tiktok.el, F.youtube.el)),
      sec('Foto', null, hero.el, about.el),
      h('div', { class: 'savebar' }, status, save));
  }

  /* =====================  AKUN  ===================== */
  async function pageAccount() {
    const F = {};
    F.current = textField('current', 'Kata sandi saat ini', '', { type: 'password', autocomplete: 'current-password' });
    F.next = textField('next', 'Kata sandi baru', '', { type: 'password', autocomplete: 'new-password', hint: 'Minimal 10 karakter. Gunakan kalimat panjang yang mudah diingat.' });
    F.again = textField('again', 'Ulangi kata sandi baru', '', { type: 'password', autocomplete: 'new-password' });
    const save = h('button', { type: 'button', class: 'btn btn-primary' }, 'Ganti kata sandi');
    save.addEventListener('click', async () => {
      Object.values(F).forEach((f) => f.clear());
      if (F.next.control.value !== F.again.control.value) { F.again.error('Kata sandi baru dan ulangannya tidak sama.'); F.again.control.focus(); return; }
      save.disabled = true;
      try {
        await api('POST', '/password', { current: F.current.control.value, next: F.next.control.value });
        const was = state.user.mustChange;
        state.user.mustChange = false;
        Object.values(F).forEach((f) => { f.control.value = ''; });
        toast('Kata sandi diganti.');
        if (was) { location.hash = '#/'; renderApp(); }
      } catch (e) { showFieldError(F, e); }
      save.disabled = false;
    });

    let users = [];
    const ulist = h('ul', { class: 'userlist' });
    const paintUsers = () => ulist.replaceChildren(...users.map((u) => h('li', {},
      h('div', {}, h('b', {}, u.username), u.me ? ' (Anda)' : '', h('small', {}, `Dibuat ${when(u.createdAt)}${u.mustChange ? ', belum mengganti kata sandi' : ''}`)),
      u.me ? null : h('button', { type: 'button', class: 'btn btn-sm btn-danger', onclick: () => removeUser(u) }, 'Hapus'))));
    async function loadUsers() { users = (await api('GET', '/users')).items; paintUsers(); }
    async function removeUser(u) {
      const ok = await confirmDialog({ title: `Hapus admin ${u.username}?`, message: 'Orang ini tidak bisa lagi masuk ke panel admin.', confirmText: 'Hapus admin', danger: true });
      if (!ok) return;
      try { await api('DELETE', `/users/${u.id}`); toast('Admin dihapus.'); await loadUsers(); } catch (e) { toast(e.message, 'bad'); }
    }
    const N = {};
    N.username = textField('username', 'Nama pengguna', '', { max: 30, hint: 'Huruf kecil, angka, titik, atau strip. Minimal 3 karakter.', autocomplete: 'off' });
    N.password = textField('password', 'Kata sandi sementara', '', { type: 'password', autocomplete: 'new-password', hint: 'Minimal 10 karakter. Orang ini wajib menggantinya saat pertama masuk.' });
    const add = h('button', { type: 'button', class: 'btn' }, ic('plus'), 'Tambah admin');
    add.addEventListener('click', async () => {
      Object.values(N).forEach((f) => f.clear());
      add.disabled = true;
      try { await api('POST', '/users', { username: N.username.control.value, password: N.password.control.value }); N.username.control.value = ''; N.password.control.value = ''; toast('Admin ditambahkan.'); await loadUsers(); }
      catch (e) { showFieldError(N, e); }
      add.disabled = false;
    });

    const locked = state.user.mustChange;
    if (!locked) await loadUsers();
    return h('div', { class: 'page' },
      pageHead('Akun', 'Kata sandi Anda dan daftar admin.'),
      locked ? h('div', { class: 'notice', role: 'alert' }, 'Anda masuk dengan kata sandi bawaan. Ganti dulu sebelum memakai panel admin.') : null,
      h('section', { class: 'section' }, h('header', {}, h('h2', {}, 'Ganti kata sandi')), h('div', { class: 'body stack' }, F.current.el, h('div', { class: 'grid2' }, F.next.el, F.again.el), h('div', {}, save))),
      locked ? null : h('section', { class: 'section' }, h('header', {}, h('h2', {}, 'Admin lain'), h('p', {}, 'Beri akses ke staf yang ikut mengelola website.')),
        h('div', { class: 'body stack' }, ulist, h('div', { class: 'grid2' }, N.username.el, N.password.el), h('div', {}, add))));
  }

  const PAGES = { '': pageDashboard, produk: pageProducts, promo: pagePromos, popup: pagePopup, pengaturan: pageSettings, akun: pageAccount };

  /* =====================  MULAI  ===================== */
  (async function boot() {
    try {
      const r = await fetch('/api/admin/me', { credentials: 'same-origin' });
      if (r.ok) {
        const d = await r.json();
        state.user = d.user; state.csrf = d.csrf;
        renderApp();
        return;
      }
    } catch { /* tampilkan login */ }
    renderLogin();
  })();
})();
