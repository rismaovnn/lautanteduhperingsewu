'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const cfg = require('../config');
const { db, now, getSetting, setSetting, log } = require('../db');
const S = require('../security');
const { invalidate, CATEGORIES, WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT } = require('../dataJs');

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(express.json({ limit: '200kb' }));
router.use(S.sameOrigin);

const DUMMY_HASH = bcrypt.hashSync('tidak-dipakai-untuk-login', 12);
const wrap = (fn) => (req, res, next) => { try { Promise.resolve(fn(req, res, next)).catch(next); } catch (e) { next(e); } };

/* =====================  Sesi & akun  ===================== */
router.post('/login', wrap(async (req, res) => {
  const username = S.clean(req.body?.username).slice(0, 60);
  const password = String(req.body?.password ?? '').slice(0, 200);
  const keys = [`ip:${req.ip}`, `user:${username.toLowerCase()}`];
  for (const k of keys) {
    const c = S.loginLimiter.check(k);
    if (!c.ok) {
      res.set('Retry-After', String(c.retryAfter));
      return res.status(429).json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(c.retryAfter / 60)} menit.` });
    }
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) {
    keys.forEach((k) => S.loginLimiter.fail(k));
    return res.status(401).json({ error: 'Nama pengguna atau kata sandi salah.' });
  }
  S.loginLimiter.clear(keys[1]);
  S.destroySession(req, res);
  const csrf = S.createSession(req, res, user.id);
  log(user.username, 'Masuk ke admin');
  res.json({ user: { username: user.username, mustChange: !!user.must_change }, csrf });
}));

router.post('/logout', (req, res) => {
  S.destroySession(req, res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  const s = S.loadSession(req);
  if (!s) return res.status(401).json({ error: 'Belum masuk.' });
  res.json({ user: s.user, csrf: s.csrf });
});

// ---- Semua rute di bawah ini wajib login (dan CSRF untuk perubahan data) ----
router.use(S.requireAuth);

router.post('/password', wrap(async (req, res) => {
  const current = String(req.body?.current ?? '');
  const next = String(req.body?.next ?? '');
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!(await bcrypt.compare(current, row.password_hash))) throw new S.ValidationError('Kata sandi saat ini salah.', 'current');
  if (next.length < 10) throw new S.ValidationError('Kata sandi baru minimal 10 karakter.', 'next');
  if (next.length > 100) throw new S.ValidationError('Kata sandi baru maksimal 100 karakter.', 'next');
  if (next === current) throw new S.ValidationError('Kata sandi baru harus berbeda dari yang lama.', 'next');
  if (next.toLowerCase().includes(row.username.toLowerCase())) throw new S.ValidationError('Kata sandi tidak boleh memuat nama pengguna.', 'next');
  db.prepare('UPDATE users SET password_hash = ?, must_change = 0 WHERE id = ?').run(await bcrypt.hash(next, 12), row.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(row.id, req.session.hash);
  log(row.username, 'Mengganti kata sandi');
  res.json({ ok: true });
}));

router.use(S.blockIfMustChange);

/* =====================  Ringkasan  ===================== */
router.get('/summary', (req, res) => {
  const c = (sql) => db.prepare(sql).get().c;
  res.json({
    productsActive: c('SELECT COUNT(*) c FROM products WHERE active = 1'),
    productsHidden: c('SELECT COUNT(*) c FROM products WHERE active = 0'),
    productsNoImage: c("SELECT COUNT(*) c FROM products WHERE active = 1 AND image = ''"),
    productsNoPrice: c('SELECT COUNT(*) c FROM products WHERE active = 1 AND price = 0'),
    promosActive: c('SELECT COUNT(*) c FROM promos WHERE active = 1'),
    promosHidden: c('SELECT COUNT(*) c FROM promos WHERE active = 0'),
    popup: { enabled: !!(getSetting('popup') || {}).enabled, title: (getSetting('popup') || {}).title || '' },
    activity: db.prepare('SELECT at, username, action, detail FROM activity ORDER BY id DESC LIMIT 12').all(),
  });
});

/* =====================  Produk  ===================== */
const productOut = (r) => ({
  id: r.id, name: r.name, series: r.series, category: r.category, cc: r.cc, price: r.price, badge: r.badge,
  priceLabel: r.price_label, image: r.image, url: r.url, desc: r.desc, active: !!r.active, sortOrder: r.sort_order,
});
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
    active: b.active === undefined || S.bool(b.active) ? 1 : 0,
  };
}
const getProduct = (id) => db.prepare('SELECT * FROM products WHERE id = ?').get(id);
const idParam = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new S.ValidationError('ID tidak valid.');
  return id;
};
const notFound = (what) => Object.assign(new Error(`${what} tidak ditemukan.`), { status: 404 });

router.get('/products', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM products ORDER BY sort_order, id').all().map(productOut), categories: CATEGORIES });
});
router.post('/products', (req, res) => {
  const v = productIn(req.body || {});
  const max = db.prepare('SELECT COALESCE(MAX(sort_order), -1) m FROM products').get().m;
  const info = db.prepare(`INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, active, sort_order, updated_at)
    VALUES(@name, @series, @category, @cc, @price, @badge, @price_label, @image, @url, @desc, @active, @sort_order, @t)`)
    .run({ ...v, sort_order: max + 1, t: now() });
  invalidate();
  log(req.user.username, 'Menambah produk', v.name);
  res.status(201).json(productOut(getProduct(info.lastInsertRowid)));
});
router.put('/products/:id', (req, res) => {
  const id = idParam(req);
  if (!getProduct(id)) throw notFound('Produk');
  const v = productIn(req.body || {});
  db.prepare(`UPDATE products SET name=@name, series=@series, category=@category, cc=@cc, price=@price, badge=@badge,
    price_label=@price_label, image=@image, url=@url, desc=@desc, active=@active, updated_at=@t WHERE id=@id`)
    .run({ ...v, id, t: now() });
  invalidate();
  log(req.user.username, 'Mengubah produk', v.name);
  res.json(productOut(getProduct(id)));
});
router.patch('/products/:id/active', (req, res) => {
  const id = idParam(req);
  const p = getProduct(id);
  if (!p) throw notFound('Produk');
  const active = S.bool(req.body?.active) ? 1 : 0;
  db.prepare('UPDATE products SET active = ?, updated_at = ? WHERE id = ?').run(active, now(), id);
  invalidate();
  log(req.user.username, active ? 'Menampilkan produk' : 'Menyembunyikan produk', p.name);
  res.json(productOut(getProduct(id)));
});
router.post('/products/:id/duplicate', (req, res) => {
  const id = idParam(req);
  const p = getProduct(id);
  if (!p) throw notFound('Produk');
  const t = now();
  const info = db.transaction(() => {
    db.prepare('UPDATE products SET sort_order = sort_order + 1 WHERE sort_order > ?').run(p.sort_order);
    return db.prepare(`INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, active, sort_order, updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,0,?,?)`)
      .run(`${p.name} (salinan)`.slice(0, 80), p.series, p.category, p.cc, p.price, p.badge, p.price_label, p.image, p.url, p.desc, p.sort_order + 1, t);
  })();
  invalidate();
  log(req.user.username, 'Menduplikat produk', p.name);
  res.status(201).json(productOut(getProduct(info.lastInsertRowid)));
});
router.delete('/products/:id', (req, res) => {
  const id = idParam(req);
  const p = getProduct(id);
  if (!p) throw notFound('Produk');
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  invalidate();
  log(req.user.username, 'Menghapus produk', p.name);
  res.json({ ok: true });
});

function reorder(table, label) {
  return (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number) : null;
    const existing = db.prepare(`SELECT id FROM ${table}`).all().map((r) => r.id).sort((a, b) => a - b);
    if (!ids || ids.length !== existing.length || [...ids].sort((a, b) => a - b).some((v, i) => v !== existing[i])) {
      throw new S.ValidationError('Daftar urutan tidak cocok. Muat ulang halaman lalu coba lagi.');
    }
    const upd = db.prepare(`UPDATE ${table} SET sort_order = ? WHERE id = ?`);
    db.transaction(() => ids.forEach((id, i) => upd.run(i, id)))();
    invalidate();
    log(req.user.username, `Mengubah urutan ${label}`);
    res.json({ ok: true });
  };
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
const getPromo = (id) => db.prepare('SELECT * FROM promos WHERE id = ?').get(id);
router.get('/promos', (req, res) => {
  res.json({ items: db.prepare('SELECT * FROM promos ORDER BY sort_order, id').all().map(promoOut) });
});
router.post('/promos', (req, res) => {
  const v = promoIn(req.body || {});
  const max = db.prepare('SELECT COALESCE(MAX(sort_order), -1) m FROM promos').get().m;
  const info = db.prepare(`INSERT INTO promos(label, title, desc, cta, message, icon, image, active, sort_order, updated_at)
    VALUES(@label, @title, @desc, @cta, @message, @icon, @image, @active, @sort_order, @t)`).run({ ...v, sort_order: max + 1, t: now() });
  invalidate();
  log(req.user.username, 'Menambah promo', v.title);
  res.status(201).json(promoOut(getPromo(info.lastInsertRowid)));
});
router.put('/promos/:id', (req, res) => {
  const id = idParam(req);
  if (!getPromo(id)) throw notFound('Promo');
  const v = promoIn(req.body || {});
  db.prepare(`UPDATE promos SET label=@label, title=@title, desc=@desc, cta=@cta, message=@message, icon=@icon,
    image=@image, active=@active, updated_at=@t WHERE id=@id`).run({ ...v, id, t: now() });
  invalidate();
  log(req.user.username, 'Mengubah promo', v.title);
  res.json(promoOut(getPromo(id)));
});
router.patch('/promos/:id/active', (req, res) => {
  const id = idParam(req);
  const p = getPromo(id);
  if (!p) throw notFound('Promo');
  const active = S.bool(req.body?.active) ? 1 : 0;
  db.prepare('UPDATE promos SET active = ?, updated_at = ? WHERE id = ?').run(active, now(), id);
  invalidate();
  log(req.user.username, active ? 'Menampilkan promo' : 'Menyembunyikan promo', p.title);
  res.json(promoOut(getPromo(id)));
});
router.delete('/promos/:id', (req, res) => {
  const id = idParam(req);
  const p = getPromo(id);
  if (!p) throw notFound('Promo');
  db.prepare('DELETE FROM promos WHERE id = ?').run(id);
  invalidate();
  log(req.user.username, 'Menghapus promo', p.title);
  res.json({ ok: true });
});
router.post('/promos/reorder', reorder('promos', 'promo'));

/* =====================  Popup  ===================== */
router.get('/popup', (req, res) => res.json(getSetting('popup') || {}));
router.put('/popup', (req, res) => {
  const b = req.body || {};
  const old = getSetting('popup') || {};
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
  setSetting('popup', v);
  invalidate();
  log(req.user.username, 'Mengubah popup', v.title);
  res.json(v);
});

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

router.get('/site', (req, res) => {
  const s = getSetting('site') || {};
  res.json({
    ...s,
    waBubble: { ...WA_BUBBLE_DEFAULT, ...(s.waBubble || {}) },
    offer: { ...OFFER_DEFAULT, ...(s.offer || {}) },
    gallery: Array.isArray(s.gallery) ? s.gallery : GALLERY_DEFAULT,
  });
});
router.put('/site', (req, res) => {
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
  setSetting('site', v);
  invalidate();
  log(req.user.username, 'Mengubah pengaturan website');
  res.json(v);
});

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
router.post('/upload', (req, res, next) => {
  const c = S.uploadLimiter.check(`up:${req.user.id}`);
  if (!c.ok) return res.status(429).json({ error: 'Terlalu banyak unggahan. Tunggu beberapa menit.' });
  S.uploadLimiter.fail(`up:${req.user.id}`);
  upload.single('file')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? `Ukuran foto maksimal ${cfg.maxUploadMb} MB.` : 'Unggahan gagal.';
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'Pilih file foto terlebih dahulu.' });
    const ext = sniff(req.file.buffer);
    if (!ext) return res.status(400).json({ error: 'Format tidak didukung. Gunakan PNG, JPG, WEBP, atau GIF.' });
    const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(cfg.uploadDir, name), req.file.buffer, { flag: 'wx' });
    log(req.user.username, 'Mengunggah foto', name);
    res.status(201).json({ url: `/uploads/${name}` });
  });
});

/* =====================  Pengguna admin  ===================== */
router.get('/users', (req, res) => {
  res.json({
    items: db.prepare('SELECT id, username, must_change, created_at FROM users ORDER BY id').all()
      .map((u) => ({ id: u.id, username: u.username, mustChange: !!u.must_change, createdAt: u.created_at, me: u.id === req.user.id })),
  });
});
router.post('/users', wrap(async (req, res) => {
  const username = S.clean(req.body?.username).toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new S.ValidationError('Nama pengguna 3–30 karakter: huruf kecil, angka, titik, strip.', 'username');
  if (password.length < 10 || password.length > 100) throw new S.ValidationError('Kata sandi sementara minimal 10 karakter.', 'password');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw new S.ValidationError('Nama pengguna sudah dipakai.', 'username');
  db.prepare('INSERT INTO users(username, password_hash, must_change, created_at) VALUES(?,?,1,?)')
    .run(username, await bcrypt.hash(password, 12), now());
  log(req.user.username, 'Menambah admin', username);
  res.status(201).json({ ok: true });
}));
router.delete('/users/:id', (req, res) => {
  const id = idParam(req);
  if (id === req.user.id) throw new S.ValidationError('Anda tidak bisa menghapus akun sendiri.');
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) throw notFound('Admin');
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  log(req.user.username, 'Menghapus admin', u.username);
  res.json({ ok: true });
});

module.exports = router;
