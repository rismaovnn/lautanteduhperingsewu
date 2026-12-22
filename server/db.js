'use strict';
// Lapisan database berbasis libSQL (SQLite):
//  - lokal  : file data/dealer.db
//  - online : Turso (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN), wajib di Vercel
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@libsql/client');
const bcrypt = require('bcryptjs');
const cfg = require('./config');

const configError = (msg) => Object.assign(new Error(msg), { code: 'CONFIG' });

let client = null;
function getClient() {
  if (client) return client;
  if (cfg.tursoUrl) {
    client = createClient({ url: cfg.tursoUrl, authToken: cfg.tursoToken || undefined });
  } else if (cfg.isServerless) {
    throw configError('TURSO_DATABASE_URL belum diisi. Di Vercel, database harus online (Turso). Lihat README.');
  } else {
    fs.mkdirSync(cfg.dataDir, { recursive: true });
    fs.mkdirSync(cfg.uploadDir, { recursive: true });
    client = createClient({ url: 'file:' + path.join(cfg.dataDir, 'dealer.db') });
  }
  return client;
}

const toObjects = (r) => r.rows.map((row) => { const o = {}; r.columns.forEach((c, i) => { o[c] = row[i]; }); return o; });
const info = (r) => ({ changes: r.rowsAffected, lastInsertRowid: r.lastInsertRowid != null ? Number(r.lastInsertRowid) : null });

async function all(sql, args = []) { return toObjects(await getClient().execute({ sql, args })); }
async function get(sql, args = []) { return (await all(sql, args))[0]; }
async function run(sql, args = []) { return info(await getClient().execute({ sql, args })); }
// Beberapa perintah sekaligus dalam satu transaksi (semua berhasil atau semua dibatalkan)
async function batch(stmts) {
  const rs = await getClient().batch(stmts.map((s) => ({ sql: s.sql, args: s.args || [] })), 'write');
  return rs.map(info);
}

const now = () => new Date().toISOString();

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    must_change INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    csrf TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    ip TEXT,
    ua TEXT)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS products (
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
    updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS promos (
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
    updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    username TEXT NOT NULL,
    action TEXT NOT NULL,
    detail TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL,
    reset_at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_products_order ON products(sort_order, id)`,
  `CREATE INDEX IF NOT EXISTS idx_promos_order ON promos(sort_order, id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at)`,
];

async function getSetting(key) {
  const r = await get('SELECT value FROM settings WHERE key = ?', [key]);
  return r ? JSON.parse(r.value) : null;
}
const setSettingStmt = (key, value) => ({
  sql: 'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  args: [key, JSON.stringify(value)],
});
const setSetting = (key, value) => run(setSettingStmt(key, value).sql, setSettingStmt(key, value).args);

async function log(username, action, detail = '') {
  await run('INSERT INTO activity(at, username, action, detail) VALUES(?,?,?,?)', [now(), username, action, String(detail).slice(0, 300)]);
  if (Math.random() < 0.1) await run('DELETE FROM activity WHERE id <= (SELECT MAX(id) FROM activity) - 300');
}

/* ---------- Isi awal dari seed.json (hanya sekali) ---------- */
async function seedIfEmpty() {
  if (await getSetting('seeded')) return;
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
  const t = now();
  const stmts = [
    // Penanda di depan: bila dua server memulai bersamaan, yang kedua gagal dan dibatalkan (tidak ada data ganda).
    { sql: "INSERT INTO settings(key, value) VALUES('seeded', 'true')" },
    setSettingStmt('site', seed.SITE),
    setSettingStmt('popup', seed.POPUP),
  ];
  seed.PRODUCTS.forEach((p, i) => stmts.push({
    sql: 'INSERT INTO products(name, series, category, cc, price, badge, price_label, image, url, desc, colors, active, sort_order, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?)',
    args: [p.name, p.series || '', p.category, p.cc || 0, p.price || 0, p.badge || '', p.priceLabel || '', p.image || '', p.url || '', p.desc || '', JSON.stringify(p.colors || []), i, t],
  }));
  seed.PROMOS.forEach((p, i) => stmts.push({
    sql: 'INSERT INTO promos(label, title, desc, cta, message, icon, image, active, sort_order, updated_at) VALUES(?,?,?,?,?,?,?,1,?,?)',
    args: [p.label || '', p.title, p.desc || '', p.cta || '', p.message || '', p.icon || 'fa-gift', p.image || '', i, t],
  }));
  try { await batch(stmts); } catch (e) { if (!(await getSetting('seeded'))) throw e; }
}

/* ---------- Akun admin pertama ---------- */
function randomPassword() {
  const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.randomBytes(16), (x) => abc[x % abc.length]).join('');
}
let firstAdminInfo = null;
async function ensureFirstAdmin() {
  const n = (await get('SELECT COUNT(*) c FROM users')).c;
  if (n > 0) return;
  const fromEnv = cfg.adminPassword.length >= 10;
  if (!fromEnv && cfg.isServerless) {
    throw configError('Belum ada akun admin. Isi ADMIN_PASSWORD (minimal 10 karakter) di Environment Variables, lalu deploy ulang.');
  }
  const password = fromEnv ? cfg.adminPassword : randomPassword();
  try {
    await run('INSERT INTO users(username, password_hash, must_change, created_at) VALUES(?,?,?,?)',
      [cfg.adminUser, bcrypt.hashSync(password, 12), fromEnv ? 0 : 1, now()]);
  } catch (e) { if ((await get('SELECT COUNT(*) c FROM users')).c > 0) return; throw e; } // dibuat server lain lebih dulu
  await log(cfg.adminUser, 'Akun admin pertama dibuat');
  firstAdminInfo = { username: cfg.adminUser, password, generated: !fromEnv };
}

/* ---------- Persiapan awal (sekali per server) ---------- */
let initPromise = null;
function init() {
  if (!initPromise) {
    initPromise = (async () => {
      const c = getClient();
      if (!cfg.tursoUrl || cfg.tursoUrl.startsWith('file:')) {
        // file lokal: tunggu bila dipakai proses lain, lalu aktifkan WAL
        try { await c.execute('PRAGMA busy_timeout = 8000'); await c.execute('PRAGMA journal_mode = WAL'); } catch { /* abaikan */ }
      }
      await batch(SCHEMA.map((sql) => ({ sql })));
      // Kolom pilihan warna produk (untuk database lama yang dibuat sebelum fitur ini)
      try { await c.execute("ALTER TABLE products ADD COLUMN colors TEXT NOT NULL DEFAULT '[]'"); } catch { /* kolom sudah ada */ }
      await seedIfEmpty();
      await ensureFirstAdmin();
    })().catch((e) => { initPromise = null; throw e; });
  }
  return initPromise;
}
const takeFirstAdmin = () => { const f = firstAdminInfo; firstAdminInfo = null; return f; };

module.exports = { all, get, run, batch, now, getSetting, setSetting, setSettingStmt, log, init, takeFirstAdmin, getClient };
