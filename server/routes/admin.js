'use strict';
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const cfg = require('../config');
const { all, get, run, batch, now, getSetting, setSettingStmt, log } = require('../db');
const S = require('../security');
const { saveImage } = require('../storage');
const { invalidate, parseColors, CATEGORIES } = require('../dataJs');
const { WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT } = require('../defaults');

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(express.json({ limit: '200kb' }));
router.use(S.sameOrigin);

const DUMMY_HASH = bcrypt.hashSync('tidak-dipakai-untuk-login', 12);
// semua handler bersifat async; kesalahan diteruskan ke penangan error di app.js
const A = (fn) => (req, res, next) => { Promise.resolve(fn(req, res, next)).catch(next); };

/* =====================  Sesi & akun  ===================== */
router.post('/login', A(async (req, res) => {
  const username = S.clean(req.body?.username).slice(0, 60);
  const password = String(req.body?.password ?? '').slice(0, 200);
  const keys = [`ip:${req.ip}`, `user:${username.toLowerCase()}`];
  for (const k of keys) {
    const c = await S.loginLimiter.check(k);
    if (!c.ok) {
      res.set('Retry-After', String(c.retryAfter));
      return res.status(429).json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(c.retryAfter / 60)} menit.` });
    }
  }
  const user = await get('SELECT * FROM users WHERE username = ?', [username]);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) {
    for (const k of keys) await S.loginLimiter.fail(k);
    return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
  }
  await S.loginLimiter.clear(keys[1]);
  await S.destroySession(req, res);
  const csrf = await S.createSession(req, res, user.id);
  await log(user.username, 'Masuk ke admin');
  res.json({ user: { username: user.username, mustChange: !!user.must_change }, csrf });
}));

router.post('/logout', A(async (req, res) => {
  await S.destroySession(req, res);
  res.json({ ok: true });
}));

router.get('/me', A(async (req, res) => {
  const s = await S.loadSession(req);
  if (!s) return res.status(401).json({ error: 'Belum masuk.' });
  res.json({ user: s.user, csrf: s.csrf });
}));

// ---- Semua rute di bawah ini wajib login (dan CSRF untuk perubahan data) ----
router.use(S.requireAuth);

router.post('/password', A(async (req, res) => {
  const current = String(req.body?.current ?? '');
  const next = String(req.body?.next ?? '');
  const row = await get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(current, row.password_hash))) throw new S.ValidationError('Kata sandi saat ini salah.', 'current');
  if (next.length < 10) throw new S.ValidationError('Kata sandi baru minimal 10 karakter.', 'next');
  if (next.length > 100) throw new S.ValidationError('Kata sandi baru maksimal 100 karakter.', 'next');
  if (next === current) throw new S.ValidationError('Kata sandi baru harus berbeda dari yang lama.', 'next');
  if (next.toLowerCase().includes(row.username.toLowerCase())) throw new S.ValidationError('Kata sandi tidak boleh memuat nama pengguna.', 'next');
  await run('UPDATE users SET password_hash = ?, must_change = 0 WHERE id = ?', [await bcrypt.hash(next, 12), row.id]);
  await run('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?', [row.id, req.session.hash]);
  await log(row.username, 'Mengganti kata sandi');
  res.json({ ok: true });
}));

router.use(S.blockIfMustChange);

/* =====================  Ringkasan  ===================== */
router.get('/summary', A(async (req, res) => {
  const c = async (sql) => (await get(sql)).c;
  const popup = (await getSetting('popup')) || {};
  res.json({
    productsActive: await c('SELECT COUNT(*) c FROM products WHERE active = 1'),
    productsHidden: await c('SELECT COUNT(*) c FROM products WHERE active = 0'),
    productsNoImage: await c("SELECT COUNT(*) c FROM products WHERE active = 1 AND image = ''"),
    productsNoPrice: await c('SELECT COUNT(*) c FROM products WHERE active = 1 AND price = 0'),
    promosActive: await c('SELECT COUNT(*) c FROM promos WHERE active = 1'),
    promosHidden: await c('SELECT COUNT(*) c FROM promos WHERE active = 0'),
    popup: { enabled: !!popup.enabled, title: popup.title || '' },
    activity: await all('SELECT at, username, action, detail FROM activity ORDER BY id DESC LIMIT 12'),
  });
}));

/* =====================  Produk  ===================== */
const productOut = (r) => ({
  id: r.id, name: r.name, series: r.series, category: r.category, cc: r.cc, price: r.price, badge: r.badge,
  priceLabel: r.price_label, image: r.image, url: r.url, desc: r.desc, colors: parseColors(r.colors), active: !!r.active, sortOrder: r.sort_order,
});
// Pilihan warna: maksimal 12, tiap warna punya nama, kode warna (#rrggbb), dan foto (opsional)
function colorsIn(raw) {
  if (raw === undefined || raw === null || raw === '') return '[]';
  if (!Array.isArray(raw)) throw new S.ValidationError('Format pilihan warna tidak valid.', 'colors');
  if (raw.length > 12) throw new S.ValidationError('Pilihan warna maksimal 12 per motor.', 'colors');
  return JSON.stringify(raw.map((c, i) => {
    const name = S.str(c && c.name, 'colors', `Nama warna ke-${i + 1}`, { min: 1, max: 30 });
    const hex = S.clean(c && c.hex).toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(hex)) throw new S.ValidationError(`Kode warna "${name}" tidak valid.`, 'colors');
    return { name, hex, image: S.safeUrl(c && c.image, 'colors', `Foto warna "${name}"`) };
  }));
}
function productIn(b) {
  const category = S.clean(b.category);
  if (!CATEGORIES[category] || category === 'all') throw new S.ValidationError('Pilih kategori motor.', 'category');
  return {
    name: S.str(b.name, 'name', 'Nama motor', { min: 1, max: 80 }),
    series: S.str(b.series, 'series', 'Model induk', { max: 40 }),
    category,
    cc: S.int(b.cc, 'cc', 'Kapasitas mesin (cc)', { max: 5000 }),
    price: S.int(b.price, 'price', 'Harga', { max: 2_000_000_000 }),
    badge: S.str(b.badge, 'badge', 'Label khusus', { max: 30 }),
    price_label: S.str(b.priceLabel, 'priceLabel', 'Keterangan harga', { max: 60 }),
    image: S.safeUrl(b.image, 'image', 'Foto'),
    url: S.safeUrl(b.url, 'url', 'Link situs resmi'),
    desc: S.str(b.desc, 'desc', 'Deskripsi', { max: 400 }),
    colors: colorsIn(b.colors),
    active: b.active === undefined || S.bool(b.active) ? 1 : 0,
  };
}
const getProduct = (id) => get('SELECT * FROM products WHERE id = ?', [id]);
const idParam = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new S.ValidationError('ID tidak valid.');
  return id;
};
const notFound = (what) => Object.assign(new Error(`${what} tidak ditemukan.`), { status: 404 });

router.get('/products', A(async (req, res) => {
  res.json({ items: (await all('SELECT * FROM products ORDER BY sort_order, id')).map(productOut), categories: CATEGORIES });
}));
router.post('/products', A(async (req, res) => {
  const v = productIn(req.body || {});
  const max = (await get('SELECT COALESCE(MAX(sort_order), -1) m FROM products')).m;
  const info = await run(`INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, colors, active, sort_order, updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  [v.name, v.series, v.category, v.cc, v.price, v.badge, v.price_label, v.image, v.url, v.desc, v.colors, v.active, max + 1, now()]);
  invalidate();
  await log(req.user.username, 'Menambah produk', v.name);
  res.status(201).json(productOut(await getProduct(info.lastInsertRowid)));
}));
router.put('/products/:id', A(async (req, res) => {
  const id = idParam(req);
  if (!(await getProduct(id))) throw notFound('Produk');
  const v = productIn(req.body || {});
  await run(`UPDATE products SET name=?, series=?, category=?, cc=?, price=?, badge=?, price_label=?, image=?, url=?, desc=?, colors=?, active=?, updated_at=? WHERE id=?`,
    [v.name, v.series, v.category, v.cc, v.price, v.badge, v.price_label, v.image, v.url, v.desc, v.colors, v.active, now(), id]);
  invalidate();
  await log(req.user.username, 'Mengubah produk', v.name);
  res.json(productOut(await getProduct(id)));
}));
router.patch('/products/:id/active', A(async (req, res) => {
  const id = idParam(req);
  const p = await getProduct(id);
  if (!p) throw notFound('Produk');
  const active = S.bool(req.body?.active) ? 1 : 0;
  await run('UPDATE products SET active = ?, updated_at = ? WHERE id = ?', [active, now(), id]);
  invalidate();
  await log(req.user.username, active ? 'Menampilkan produk' : 'Menyembunyikan produk', p.name);
  res.json(productOut(await getProduct(id)));
}));
router.post('/products/:id/duplicate', A(async (req, res) => {
  const id = idParam(req);
  const p = await getProduct(id);
  if (!p) throw notFound('Produk');
  const rs = await batch([
    { sql: 'UPDATE products SET sort_order = sort_order + 1 WHERE sort_order > ?', args: [p.sort_order] },
    { sql: `INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, colors, active, sort_order, updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,0,?,?)`,
    args: [`${p.name} (salinan)`.slice(0, 80), p.series, p.category, p.cc, p.price, p.badge, p.price_label, p.image, p.url, p.desc, p.colors || '[]', p.sort_order + 1, now()] },
  ]);
  invalidate();
  await log(req.user.username, 'Menduplikat produk', p.name);
  res.status(201).json(productOut(await getProduct(rs[1].lastInsertRowid)));
}));
router.delete('/products/:id', A(async (req, res) => {
  const id = idParam(req);
  const p = await getProduct(id);
  if (!p) throw notFound('Produk');
  await run('DELETE FROM products WHERE id = ?', [id]);
  invalidate();
  await log(req.user.username, 'Menghapus produk', p.name);
  res.json({ ok: true });
}));

function reorder(table, label) {
  return A(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : null;
    const existing = (await all(`SELECT id FROM ${table}`)).map((r) => r.id).sort((a, b) => a - b);
    if (!ids || ids.length !== existing.length || [...ids].sort((a, b) => a - b).some((v, i) => v !== existing[i])) {
      throw new S.ValidationError('Daftar urutan tidak cocok. Muat ulang halaman lalu coba lagi.');
    }
    await batch(ids.map((id, i) => ({ sql: `UPDATE ${table} SET sort_order = ? WHERE id = ?`, args: [i, id] })));
    invalidate();
    await log(req.user.username, `Mengubah urutan ${label}`);
    res.json({ ok: true });
  });
}
router.post('/products/reorder', reorder('products', 'produk'));

/* =====================  Promo  ===================== */
const promoOut = (r) => ({
  id: r.id, label: r.label, title: r.title, desc: r.desc, cta: r.cta, message: r.message, icon: r.icon,
  image: r.image, active: !!r.active, sortOrder: r.sort_order,
});
function promoIn(b) {
  const icon = S.clean(b.icon) || 'fa-gift';
  if (!/^fa-[a-z0-9-]{2,40}$/.test(icon)) throw new S.ValidationError('Ikon tidak valid.', 'icon');
  return {
    label: S.str(b.label, 'label', 'Label promo', { max: 40 }),
    title: S.str(b.title, 'title', 'Judul promo', { min: 1, max: 100 }),
    desc: S.str(b.desc, 'desc', 'Deskripsi', { max: 300 }),
    cta: S.str(b.cta, 'cta', 'Teks tombol', { max: 40 }),
    message: S.str(b.message, 'message', 'Pesan WhatsApp', { max: 300 }),
    icon,
    image: S.safeUrl(b.image, 'image', 'Gambar banner'),
    active: b.active === undefined || S.bool(b.active) ? 1 : 0,
  };
}
const getPromo = (id) => get('SELECT * FROM promos WHERE id = ?', [id]);
router.get('/promos', A(async (req, res) => {
  res.json({ items: (await all('SELECT * FROM promos ORDER BY sort_order, id')).map(promoOut) });
}));
router.post('/promos', A(async (req, res) => {
  const v = promoIn(req.body || {});
  const max = (await get('SELECT COALESCE(MAX(sort_order), -1) m FROM promos')).m;
  const info = await run(`INSERT INTO promos(label, title, desc, cta, message, icon, image, active, sort_order, updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?)`, [v.label, v.title, v.desc, v.cta, v.message, v.icon, v.image, v.active, max + 1, now()]);
  invalidate();
  await log(req.user.username, 'Menambah promo', v.title);
  res.status(201).json(promoOut(await getPromo(info.lastInsertRowid)));
}));
router.put('/promos/:id', A(async (req, res) => {
  const id = idParam(req);
  if (!(await getPromo(id))) throw notFound('Promo');
  const v = promoIn(req.body || {});
  await run('UPDATE promos SET label=?, title=?, desc=?, cta=?, message=?, icon=?, image=?, active=?, updated_at=? WHERE id=?',
    [v.label, v.title, v.desc, v.cta, v.message, v.icon, v.image, v.active, now(), id]);
  invalidate();
  await log(req.user.username, 'Mengubah promo', v.title);
  res.json(promoOut(await getPromo(id)));
}));
router.patch('/promos/:id/active', A(async (req, res) => {
  const id = idParam(req);
  const p = await getPromo(id);
  if (!p) throw notFound('Promo');
  const active = S.bool(req.body?.active) ? 1 : 0;
  await run('UPDATE promos SET active = ?, updated_at = ? WHERE id = ?', [active, now(), id]);
  invalidate();
  await log(req.user.username, active ? 'Menampilkan promo' : 'Menyembunyikan promo', p.title);
  res.json(promoOut(await getPromo(id)));
}));
router.delete('/promos/:id', A(async (req, res) => {
  const id = idParam(req);
  const p = await getPromo(id);
  if (!p) throw notFound('Promo');
  await run('DELETE FROM promos WHERE id = ?', [id]);
  invalidate();
  await log(req.user.username, 'Menghapus promo', p.title);
  res.json({ ok: true });
}));
router.post('/promos/reorder', reorder('promos', 'promo'));

/* =====================  Popup  ===================== */
router.get('/popup', A(async (req, res) => res.json((await getSetting('popup')) || {})));
router.put('/popup', A(async (req, res) => {
  const b = req.body || {};
  const old = (await getSetting('popup')) || {};
  const v = {
    enabled: S.bool(b.enabled),
    id: old.id || '',
    delayMs: S.int(b.delayMs, 'delayMs', 'Jeda tampil (milidetik)', { max: 30000 }),
    image: S.safeUrl(b.image, 'image', 'Gambar popup'),
    label: S.str(b.label, 'label', 'Label', { max: 40 }),
    title: S.str(b.title, 'title', 'Judul', { min: 1, max: 100 }),
    desc: S.str(b.desc, 'desc', 'Deskripsi', { max: 400 }),
    ctaText: S.str(b.ctaText, 'ctaText', 'Teks tombol', { min: 1, max: 40 }),
    ctaMessage: S.str(b.ctaMessage, 'ctaMessage', 'Pesan WhatsApp', { max: 300 }),
  };
  // id baru = popup muncul lagi untuk pengunjung yang pernah menutupnya
  if (S.bool(b.reshow) || !v.id) v.id = 'popup-' + Date.now().toString(36);
  const st = setSettingStmt('popup', v);
  await run(st.sql, st.args);
  invalidate();
  await log(req.user.username, 'Mengubah popup', v.title);
  res.json(v);
}));

/* =====================  Pengaturan website  ===================== */
function offerIn(o) {
  const headIn = Array.isArray(o.headline) ? o.headline : [];
  const headline = [0, 1, 2].map((i) => S.str(headIn[i], 'offerL' + (i + 1), 'Judul baris ' + (i + 1), { max: 40 }));
  const itemsIn = Array.isArray(o.items) ? o.items : [];
  if (itemsIn.length > 8) throw new S.ValidationError('Poin keunggulan maksimal 8.', 'offerItems');
  const items = itemsIn.map((x) => S.str(x, 'offerItems', 'Poin keunggulan', { max: 90 })).filter(Boolean);
  const v = {
    enabled: S.bool(o.enabled),
    eyebrow: S.str(o.eyebrow, 'offerEyebrow', 'Label kecil', { max: 40 }),
    headline,
    items,
    ctaText: S.str(o.ctaText, 'offerCta', 'Teks tombol', { max: 40 }),
    ctaMessage: S.str(o.ctaMessage, 'offerCtaMsg', 'Pesan WhatsApp', { max: 300 }),
  };
  if (v.enabled && !items.length) throw new S.ValidationError('Isi minimal satu poin keunggulan, atau matikan blok penawaran.', 'offerItems');
  if (v.enabled && !headline[1]) throw new S.ValidationError('Judul baris 2 wajib diisi.', 'offerL2');
  return v;
}
function galleryIn(g) {
  const list = Array.isArray(g) ? g : [];
  if (list.length > 6) throw new S.ValidationError('Galeri maksimal 6 foto.', 'gallery');
  return list.map((x, i) => ({
    image: S.safeUrl(x?.image, 'gallery', `Foto galeri ${i + 1}`),
    title: S.str(x?.title, 'gallery', `Judul foto ${i + 1}`, { max: 60 }),
    caption: S.str(x?.caption, 'gallery', `Keterangan foto ${i + 1}`, { max: 100 }),
  })).filter((x) => x.image);
}

router.get('/site', A(async (req, res) => {
  const s = (await getSetting('site')) || {};
  res.json({
    ...s,
    waBubble: { ...WA_BUBBLE_DEFAULT, ...(s.waBubble || {}) },
    offer: { ...OFFER_DEFAULT, ...(s.offer || {}) },
    gallery: Array.isArray(s.gallery) ? s.gallery : GALLERY_DEFAULT,
  });
}));
router.put('/site', A(async (req, res) => {
  const b = req.body || {};
  let wa = String(b.whatsapp ?? '').replace(/\D/g, '');
  if (wa.startsWith('0')) wa = '62' + wa.slice(1);
  if (wa.length < 9 || wa.length > 15) throw new S.ValidationError('Nomor WhatsApp tidak valid. Contoh: 081234567890.', 'whatsapp');
  const hoursIn = Array.isArray(b.hours) ? b.hours : [];
  if (hoursIn.length > 7) throw new S.ValidationError('Jam operasional maksimal 7 baris.', 'hours');
  const hours = hoursIn.map((h) => ({ day: S.str(h?.day, 'hours', 'Hari', { min: 1, max: 40 }), time: S.str(h?.time, 'hours', 'Jam', { min: 1, max: 40 }) }));
  const so = b.social || {};
  const social = {};
  for (const k of ['instagram', 'facebook', 'tiktok', 'youtube']) social[k] = S.safeUrl(so[k], k, 'Link ' + k, { allowHash: true }) || '#';
  const v = {
    name: S.str(b.name, 'name', 'Nama dealer', { min: 1, max: 80 }),
    tagline: S.str(b.tagline, 'tagline', 'Tagline', { max: 80 }),
    whatsapp: wa,
    phoneDisplay: S.str(b.phoneDisplay, 'phoneDisplay', 'Nomor tampilan', { min: 1, max: 30 }),
    waDefaultMessage: S.str(b.waDefaultMessage, 'waDefaultMessage', 'Pesan WhatsApp bawaan', { max: 300 }),
    address: S.str(b.address, 'address', 'Alamat', { min: 1, max: 200 }),
    mapsQuery: S.str(b.mapsQuery, 'mapsQuery', 'Pencarian Google Maps', { min: 1, max: 200 }),
    hours,
    social,
    waBubble: {
      enabled: S.bool(b.waBubble?.enabled),
      title: S.str(b.waBubble?.title, 'waBubbleTitle', 'Judul gelembung', { max: 40 }),
      text: S.str(b.waBubble?.text, 'waBubbleText', 'Isi gelembung', { max: 90 }),
    },
    offer: offerIn(b.offer || {}),
    gallery: galleryIn(b.gallery),
    heroImage: S.safeUrl(b.heroImage, 'heroImage', 'Foto utama'),
    aboutImage: S.safeUrl(b.aboutImage, 'aboutImage', 'Foto tentang kami'),
  };
  if (v.waBubble.enabled && !v.waBubble.title) throw new S.ValidationError('Judul gelembung wajib diisi bila gelembung diaktifkan.', 'waBubbleTitle');
  const st = setSettingStmt('site', v);
  await run(st.sql, st.args);
  invalidate();
  await log(req.user.username, 'Mengubah pengaturan website');
  res.json(v);
}));

/* =====================  Unggah foto  ===================== */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: cfg.maxUploadMb * 1024 * 1024, files: 1 } });
function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.slice(1, 4).toString() === 'PNG') return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp';
  if (buf.slice(0, 4).toString() === 'GIF8') return 'gif';
  return null;
}
router.post('/upload', A(async (req, res) => {
  const lim = `${req.user.id}`;
  const c = await S.uploadLimiter.check(lim);
  if (!c.ok) return res.status(429).json({ error: 'Terlalu banyak unggahan. Tunggu beberapa menit.' });
  await S.uploadLimiter.fail(lim); // dihitung sebagai satu unggahan
  await new Promise((resolve, reject) => upload.single('file')(req, res, (err) => (err ? reject(err) : resolve())));
  if (!req.file) return res.status(400).json({ error: 'Pilih file foto terlebih dahulu.' });
  const ext = sniff(req.file.buffer);
  if (!ext) return res.status(400).json({ error: 'Format tidak didukung. Gunakan PNG, JPG, WEBP, atau GIF.' });
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const url = await saveImage(name, req.file.buffer, ext);
  await log(req.user.username, 'Mengunggah foto', name);
  res.status(201).json({ url });
}));

/* =====================  Pengguna admin  ===================== */
router.get('/users', A(async (req, res) => {
  res.json({
    items: (await all('SELECT id, username, must_change, created_at FROM users ORDER BY id'))
      .map((u) => ({ id: u.id, username: u.username, mustChange: !!u.must_change, createdAt: u.created_at, me: u.id === req.user.id })),
  });
}));
router.post('/users', A(async (req, res) => {
  const username = S.clean(req.body?.username).toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new S.ValidationError('Nama pengguna 3–30 karakter: huruf kecil, angka, titik, strip.', 'username');
  if (password.length < 10 || password.length > 100) throw new S.ValidationError('Kata sandi sementara minimal 10 karakter.', 'password');
  if (await get('SELECT 1 AS x FROM users WHERE username = ?', [username])) throw new S.ValidationError('Nama pengguna sudah dipakai.', 'username');
  await run('INSERT INTO users(username, password_hash, must_change, created_at) VALUES(?,?,1,?)', [username, await bcrypt.hash(password, 12), now()]);
  await log(req.user.username, 'Menambah admin', username);
  res.status(201).json({ ok: true });
}));
router.delete('/users/:id', A(async (req, res) => {
  const id = idParam(req);
  if (id === req.user.id) throw new S.ValidationError('Anda tidak bisa menghapus akun sendiri.');
  const u = await get('SELECT * FROM users WHERE id = ?', [id]);
  if (!u) throw notFound('Admin');
  await batch([{ sql: 'DELETE FROM sessions WHERE user_id = ?', args: [id] }, { sql: 'DELETE FROM users WHERE id = ?', args: [id] }]);
  await log(req.user.username, 'Menghapus admin', u.username);
  res.json({ ok: true });
}));

module.exports = router;
