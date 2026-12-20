'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const cfg = require('./config');

fs.mkdirSync(cfg.dataDir, { recursive: true });
fs.mkdirSync(cfg.uploadDir, { recursive: true });

const db = new Database(path.join(cfg.dataDir, 'dealer.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ip TEXT,
  ua TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  series TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  cc INTEGER NOT NULL DEFAULT 0,
  price INTEGER NOT NULL DEFAULT 0,
  badge TEXT NOT NULL DEFAULT '',
  price_label TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  desc TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS promos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  desc TEXT NOT NULL DEFAULT '',
  cta TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'fa-gift',
  image TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  username TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_products_order ON products(sort_order, id);
CREATE INDEX IF NOT EXISTS idx_promos_order ON promos(sort_order, id);
CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);
`);

const now = () => new Date().toISOString();

const getSetting = (key) => {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return r ? JSON.parse(r.value) : null;
};
const setSetting = (key, value) =>
  db.prepare('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, JSON.stringify(value));

function log(username, action, detail = '') {
  db.prepare('INSERT INTO activity(at, username, action, detail) VALUES(?,?,?,?)')
    .run(now(), username, action, String(detail).slice(0, 300));
  db.prepare('DELETE FROM activity WHERE id <= (SELECT MAX(id) FROM activity) - 300').run();
}

/* ---------- Isi awal dari seed.json (hanya sekali) ---------- */
function seedIfEmpty() {
  if (getSetting('seeded')) return;
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
  const t = now();
  db.transaction(() => {
    setSetting('site', seed.SITE);
    setSetting('popup', seed.POPUP);
    const insP = db.prepare(`INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, active, sort_order, updated_at)
      VALUES(@name, @series, @category, @cc, @price, @badge, @price_label, @image, @url, @desc, 1, @sort_order, @t)`);
    seed.PRODUCTS.forEach((p, i) => insP.run({
      name: p.name, series: p.series || '', category: p.category, cc: p.cc || 0, price: p.price || 0,
      badge: p.badge || '', price_label: p.priceLabel || '', image: p.image || '', url: p.url || '',
      desc: p.desc || '', sort_order: i, t,
    }));
    const insR = db.prepare(`INSERT INTO promos(label, title, desc, cta, message, icon, image, active, sort_order, updated_at)
      VALUES(@label, @title, @desc, @cta, @message, @icon, @image, 1, @sort_order, @t)`);
    seed.PROMOS.forEach((p, i) => insR.run({
      label: p.label || '', title: p.title, desc: p.desc || '', cta: p.cta || '', message: p.message || '',
      icon: p.icon || 'fa-gift', image: p.image || '', sort_order: i, t,
    }));
    setSetting('seeded', true);
  })();
}

/* ---------- Akun admin pertama ---------- */
function randomPassword() {
  const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.randomBytes(16);
  return Array.from(b, (x) => abc[x % abc.length]).join('');
}

function ensureFirstAdmin() {
  const n = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (n > 0) return null;
  const fromEnv = cfg.adminPassword.length >= 10;
  const password = fromEnv ? cfg.adminPassword : randomPassword();
  db.prepare('INSERT INTO users(username, password_hash, must_change, created_at) VALUES(?,?,?,?)')
    .run(cfg.adminUser, bcrypt.hashSync(password, 12), fromEnv ? 0 : 1, now());
  log(cfg.adminUser, 'Akun admin pertama dibuat');
  return { username: cfg.adminUser, password, generated: !fromEnv };
}

module.exports = { db, now, getSetting, setSetting, log, seedIfEmpty, ensureFirstAdmin };
