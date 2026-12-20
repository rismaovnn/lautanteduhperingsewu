'use strict';
const express = require('express');
const compression = require('compression');
const cfg = require('./config');
const { seedIfEmpty, ensureFirstAdmin } = require('./db');
const { getDataJs } = require('./dataJs');
const S = require('./security');

seedIfEmpty();
const firstAdmin = ensureFirstAdmin();

const app = express();
app.disable('x-powered-by');
if (cfg.trustProxy) app.set('trust proxy', /^\d+$/.test(cfg.trustProxy) ? Number(cfg.trustProxy) : cfg.trustProxy);
app.use(compression());
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (cfg.isProd && req.secure) res.set('Strict-Transport-Security', 'max-age=15552000');
  next();
});

app.get('/healthz', (req, res) => res.type('text').send('ok'));

// Data website dibuat dari database (menggantikan file data.js statis)
app.get('/assets/js/data.js', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.type('application/javascript; charset=utf-8').send(getDataJs());
});

// Foto yang diunggah lewat admin
app.use('/uploads', express.static(cfg.uploadDir, {
  index: false, dotfiles: 'ignore', maxAge: '7d', immutable: true,
  setHeaders: (res) => res.set('Content-Security-Policy', "default-src 'none'"),
}));

// API admin
app.use('/api/admin', require('./routes/admin'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Tidak ditemukan.' }));

// Halaman admin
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
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Terjadi kesalahan di server.' });
});

app.listen(cfg.port, () => {
  console.log(`\nDealer Yamaha Lampung berjalan di http://localhost:${cfg.port}`);
  console.log(`Panel admin:               http://localhost:${cfg.port}/admin/`);
  if (firstAdmin) {
    console.log('\n================ AKUN ADMIN PERTAMA ================');
    console.log(` Nama pengguna : ${firstAdmin.username}`);
    console.log(` Kata sandi    : ${firstAdmin.generated ? firstAdmin.password : '(sesuai ADMIN_PASSWORD di .env)'}`);
    if (firstAdmin.generated) console.log(' Catat sekarang, kata sandi ini tidak ditampilkan lagi.\n Anda akan diminta menggantinya saat pertama masuk.');
    console.log('====================================================\n');
  }
});
