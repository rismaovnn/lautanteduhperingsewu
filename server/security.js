'use strict';
const crypto = require('crypto');
const cfg = require('./config');
const { db } = require('./db');

const COOKIE = 'dyl_sid';
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

/* ---------- Cookie ---------- */
function parseCookies(header = '') {
  const out = {};
  header.split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i < 0) return;
    out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function isSecure(req) {
  if (cfg.cookieSecure === 'true') return true;
  if (cfg.cookieSecure === 'false') return false;
  return req.secure; // otomatis: aktif bila lewat HTTPS (butuh TRUST_PROXY di belakang proxy)
}
function setSessionCookie(req, res, token, maxAgeSec) {
  const parts = [`${COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAgeSec}`];
  if (isSecure(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}
function clearSessionCookie(req, res) {
  const parts = [`${COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (isSecure(req)) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

/* ---------- Sesi ---------- */
function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  const t = Date.now();
  const ttl = cfg.sessionHours * 3600 * 1000;
  db.prepare('INSERT INTO sessions(token_hash, user_id, csrf, created_at, last_seen, expires_at, ip, ua) VALUES(?,?,?,?,?,?,?,?)')
    .run(sha256(token), userId, csrf, t, t, t + ttl, req.ip || '', String(req.get('user-agent') || '').slice(0, 200));
  setSessionCookie(req, res, token, Math.floor(ttl / 1000));
  return csrf;
}
function destroySession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
  clearSessionCookie(req, res);
}
function loadSession(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  const row = db.prepare(`SELECT s.token_hash, s.csrf, s.last_seen, s.expires_at, u.id AS uid, u.username, u.must_change
    FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(sha256(token));
  if (!row) return null;
  const t = Date.now();
  if (row.expires_at < t) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
    return null;
  }
  // perpanjang sesi (maksimal sekali per 5 menit)
  if (t - row.last_seen > 5 * 60 * 1000) {
    db.prepare('UPDATE sessions SET last_seen = ?, expires_at = ? WHERE token_hash = ?')
      .run(t, t + cfg.sessionHours * 3600 * 1000, row.token_hash);
  }
  return { csrf: row.csrf, user: { id: row.uid, username: row.username, mustChange: !!row.must_change }, hash: row.token_hash };
}
setInterval(() => db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now()), 10 * 60 * 1000).unref();

/* ---------- Middleware ---------- */
function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch { /* diabaikan */ }
    if (host !== req.get('host')) return res.status(403).json({ error: 'Permintaan ditolak (asal tidak sesuai).' });
  }
  next();
}
function requireAuth(req, res, next) {
  const s = loadSession(req);
  if (!s) return res.status(401).json({ error: 'Sesi berakhir. Silakan masuk lagi.' });
  req.session = s;
  req.user = s.user;
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const sent = Buffer.from(String(req.get('x-csrf-token') || ''));
    const real = Buffer.from(s.csrf);
    if (sent.length !== real.length || !crypto.timingSafeEqual(sent, real)) {
      return res.status(403).json({ error: 'Token keamanan tidak valid. Muat ulang halaman lalu coba lagi.' });
    }
  }
  next();
}
// Akun dengan kata sandi bawaan wajib menggantinya dulu.
function blockIfMustChange(req, res, next) {
  if (req.user.mustChange) {
    return res.status(403).json({ error: 'Ganti kata sandi bawaan terlebih dahulu.', code: 'must_change' });
  }
  next();
}

/* ---------- Pembatas percobaan (in-memory) ---------- */
function makeLimiter({ max, windowMs }) {
  const hits = new Map();
  setInterval(() => { const t = Date.now(); for (const [k, v] of hits) if (v.reset < t) hits.delete(k); }, 60 * 1000).unref();
  return {
    check(key) {
      const t = Date.now();
      const v = hits.get(key);
      if (!v || v.reset < t) return { ok: true };
      return v.count >= max ? { ok: false, retryAfter: Math.ceil((v.reset - t) / 1000) } : { ok: true };
    },
    fail(key) {
      const t = Date.now();
      const v = hits.get(key);
      if (!v || v.reset < t) hits.set(key, { count: 1, reset: t + windowMs });
      else v.count++;
    },
    clear(key) { hits.delete(key); },
  };
}
const loginLimiter = makeLimiter({ max: 8, windowMs: 15 * 60 * 1000 });
const uploadLimiter = makeLimiter({ max: 40, windowMs: 10 * 60 * 1000 });

/* ---------- Validasi ---------- */
class ValidationError extends Error {
  constructor(message, field) { super(message); this.field = field; this.status = 400; }
}
const clean = (v) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
function str(v, field, label, { min = 0, max = 200 } = {}) {
  const s = clean(v);
  if (s.length < min) throw new ValidationError(min === 1 ? `${label} wajib diisi.` : `${label} minimal ${min} karakter.`, field);
  if (s.length > max) throw new ValidationError(`${label} maksimal ${max} karakter.`, field);
  return s;
}
function int(v, field, label, { min = 0, max = 2_000_000_000 } = {}) {
  const n = Number(String(v ?? '').replace(/[^\d-]/g, ''));
  if (!Number.isInteger(n) || n < min || n > max) throw new ValidationError(`${label} harus berupa angka ${min}–${max.toLocaleString('id-ID')}.`, field);
  return n;
}
function bool(v) { return v === true || v === 1 || v === '1' || v === 'true'; }
// URL aman: http(s), /uploads/..., atau assets/... (tidak boleh javascript:, data:, dsb.)
function safeUrl(v, field, label, { allowHash = false } = {}) {
  const s = clean(v);
  if (!s) return '';
  if (s.length > 600) throw new ValidationError(`${label} terlalu panjang.`, field);
  if (allowHash && s === '#') return s;
  if (/^\/uploads\/[A-Za-z0-9._-]+$/.test(s)) return s;
  if (/^assets\/[A-Za-z0-9._\/-]+$/.test(s) && !s.includes('..')) return s;
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch { /* jatuh ke error */ }
  throw new ValidationError(`${label} harus berupa alamat http(s):// yang valid atau hasil unggahan.`, field);
}

module.exports = {
  createSession, destroySession, loadSession, sameOrigin, requireAuth, blockIfMustChange,
  loginLimiter, uploadLimiter, ValidationError, clean, str, int, bool, safeUrl,
};
