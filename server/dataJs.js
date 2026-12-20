'use strict';
// Membuat /assets/js/data.js dari database, dengan bentuk yang sama persis seperti
// file data.js statis lama, sehingga main.js tidak perlu diubah.
const { db, getSetting } = require('./db');

const CATEGORIES = { all: 'Semua', maxi: 'MAXI', classy: 'CLASSY', matic: 'MATIC', sport: 'SPORT', offroad: 'OFF-ROAD', moped: 'MOPED' };

const { WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT } = require('./defaults');

let cache = null;
const invalidate = () => { cache = null; };

function build() {
  const site = getSetting('site') || {};
  const SITE = {
    ...site,
    waBubble: { ...WA_BUBBLE_DEFAULT, ...(site.waBubble || {}) },
    offer: { ...OFFER_DEFAULT, ...(site.offer || {}) },
    gallery: Array.isArray(site.gallery) ? site.gallery : GALLERY_DEFAULT,
    useLocalImages: false,
  };
  const PRODUCTS = db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY sort_order, id').all().map((r) => {
    const p = { name: r.name, series: r.series || r.name, category: r.category, cc: r.cc, price: r.price, badge: r.badge };
    if (r.price_label) p.priceLabel = r.price_label;
    p.image = r.image; p.url = r.url; p.desc = r.desc;
    return p;
  });
  const PROMOS = db.prepare('SELECT * FROM promos WHERE active = 1 ORDER BY sort_order, id').all().map((r) => ({
    label: r.label, title: r.title, desc: r.desc, cta: r.cta, message: r.message, icon: r.icon, image: r.image,
  }));
  const POPUP = getSetting('popup') || { enabled: false };
  const j = (o) => JSON.stringify(o, null, 1);
  return `/* File ini dibuat otomatis oleh server dari database admin. Ubah lewat halaman /admin. */
const SITE = ${j(SITE)};
const PRODUCTS = ${j(PRODUCTS)};
const CATEGORIES = ${j(CATEGORIES)};
const PROMOS = ${j(PROMOS)};
const POPUP = ${j(POPUP)};
`;
}

function getDataJs() {
  if (!cache) cache = build();
  return cache;
}

module.exports = { getDataJs, invalidate, CATEGORIES, WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT };
