'use strict';
// Aplikasi Express (tanpa listen). Dipakai oleh server lokal (server/index.js) dan oleh Vercel (api/index.js).
const express = require('express');
const compression = require('compression');
const cfg = require('./config');
const { init } = require('./db');
const { getDataJs } = require('./dataJs');
const S = require('./security');

const app = express();
app.disable('x-powered-by');
if (cfg.trustProxy) app.set('trust proxy', /^\d+$/.test(cfg.trustProxy) ? Number(cfg.trustProxy) : cfg.trustProxy);
app.use(compression());
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if ((cfg.isProd || cfg.isServerless) && req.secure) res.set('Strict-Transport-Security', 'max-age=15552000');
  next();
});

app.get('/healthz', (req, res) => res.type('text').send('ok'));

// Data website dibuat dari database. Dua alamat disediakan (alamat lama tetap berfungsi).
app.get(['/api/data.js', '/assets/js/data.js'], async (req, res) => {
  await init().catch((e) => console.error('init:', e.message)); // bila gagal, getDataJs memakai data awal
  res.set('Cache-Control', cfg.isServerless ? 'public, max-age=0, s-maxage=15, stale-while-revalidate=120' : 'no-cache');
  res.type('application/javascript; charset=utf-8').send(await getDataJs());
});

// API admin
const ready = (req, res, next) => init().then(() => next(), next);
app.use('/api/admin', ready, require('./routes/admin'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Tidak ditemukan.' }));

// Foto unggahan (mode lokal)
app.use('/uploads', express.static(cfg.uploadDir, {
  index: false, dotfiles: 'ignore', maxAge: '7d', immutable: true,
  setHeaders: (res) => res.set('Content-Security-Policy', "default-src 'none'"),
}));

// Halaman admin (di Vercel, file ini disajikan statis dan header diatur lewat vercel.json)
app.use('/admin', (req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'no-cache',
  });
  next();
}, express.static(cfg.adminDir, { index: 'index.html', dotfiles: 'ignore' }));

// Website publik
app.use(express.static(cfg.publicDir, {
  dotfiles: 'ignore',
  setHeaders: (res, file) => {
    res.set('Cache-Control', /\.(html|js|css)$/.test(file) ? 'no-cache' : 'public, max-age=86400');
  },
}));

app.use((req, res) => res.status(404).type('text').send('Halaman tidak ditemukan.'));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof S.ValidationError) return res.status(400).json({ error: err.message, field: err.field });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Data yang dikirim tidak valid.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Data terlalu besar.' });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: `Ukuran foto maksimal ${cfg.maxUploadMb} MB.` });
  if (err.name === 'MulterError') return res.status(400).json({ error: 'Unggahan gagal.' });
  if (err.code === 'CONFIG') return res.status(500).json({ error: err.message }); // petunjuk pengaturan, tanpa data rahasia
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan di server.' });
});

module.exports = app;
