'use strict';
// Membuat data.js untuk website dari database (bentuknya sama seperti file data.js statis lama).
const fs = require('fs');
const path = require('path');
const { all, getSetting } = require('./db');
const cfg = require('./config');
const { WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT } = require('./defaults');

const CATEGORIES = { all: 'Semua', maxi: 'MAXI', classy: 'CLASSY', matic: 'MATIC', sport: 'SPORT', offroad: 'OFF-ROAD', moped: 'MOPED' };

// Lokal: disimpan sampai ada perubahan. Online (banyak server): hanya beberapa detik.
const TTL = cfg.isServerless ? 5000 : Infinity;
let cache = null;
let cacheAt = 0;
const invalidate = () => { cache = null; };
// Pilihan warna tersimpan sebagai teks JSON di database
function parseColors(raw) {
  try { const a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}

const render = ({ SITE, PRODUCTS, PROMOS, POPUP }) => {
  const j = (o) => JSON.stringify(o, null, 1);
  return `/* File ini dibuat otomatis oleh server dari database admin. Ubah lewat halaman /admin. */
const SITE = ${j(SITE)};
const PRODUCTS = ${j(PRODUCTS)};
const CATEGORIES = ${j(CATEGORIES)};
const PROMOS = ${j(PROMOS)};
const POPUP = ${j(POPUP)};
`;
};

async function build() {
  const site = (await getSetting('site')) || {};
  const SITE = {
    ...site,
    waBubble: { ...WA_BUBBLE_DEFAULT, ...(site.waBubble || {}) },
    offer: { ...OFFER_DEFAULT, ...(site.offer || {}) },
    gallery: Array.isArray(site.gallery) ? site.gallery : GALLERY_DEFAULT,
    useLocalImages: false,
  };
  const PRODUCTS = (await all('SELECT * FROM products WHERE active = 1 ORDER BY sort_order, id')).map((r) => {
    const p = { name: r.name, series: r.series || r.name, category: r.category, cc: r.cc, price: r.price, badge: r.badge };
    if (r.price_label) p.priceLabel = r.price_label;
    p.image = r.image; p.url = r.url; p.desc = r.desc;
    const colors = parseColors(r.colors);
    if (colors.length) p.colors = colors;
    return p;
  });
  const PROMOS = (await all('SELECT * FROM promos WHERE active = 1 ORDER BY sort_order, id')).map((r) => ({
    label: r.label, title: r.title, desc: r.desc, cta: r.cta, message: r.message, icon: r.icon, image: r.image,
  }));
  const POPUP = (await getSetting('popup')) || { enabled: false };
  return render({ SITE, PRODUCTS, PROMOS, POPUP });
}

// Cadangan bila database tidak bisa dihubungi: website tetap tampil dengan data awal.
function fromSeed() {
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
  return render({ SITE: { ...seed.SITE, useLocalImages: false }, PRODUCTS: seed.PRODUCTS, PROMOS: seed.PROMOS, POPUP: seed.POPUP });
}

async function getDataJs() {
  if (cache && Date.now() - cacheAt < TTL) return cache;
  try {
    cache = await build();
    cacheAt = Date.now();
    return cache;
  } catch (e) {
    console.error('data.js: gagal membaca database, memakai data awal:', e.message);
    return cache || fromSeed();
  }
}

module.exports = { getDataJs, invalidate, parseColors, CATEGORIES };
