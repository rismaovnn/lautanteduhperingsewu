'use strict';
const path = require('path');
const root = path.join(__dirname, '..');
require('dotenv').config({ path: path.join(root, '.env') });

const abs = (p, def) => path.resolve(root, p || def);
// Di Vercel (serverless) disk bersifat sementara: database harus online (Turso) dan foto di Vercel Blob.
const isServerless = !!process.env.VERCEL;

module.exports = {
  root,
  isServerless,
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  publicDir: path.join(root, 'public'),
  adminDir: path.join(root, 'public', 'admin'),
  // Mode lokal: database berupa file dan foto di folder uploads/.
  dataDir: abs(process.env.DATA_DIR, 'data'),
  uploadDir: abs(process.env.UPLOAD_DIR, 'uploads'),
  // Mode online: isi dua variabel ini (Turso) dan BLOB_READ_WRITE_TOKEN (Vercel Blob).
  tursoUrl: process.env.TURSO_DATABASE_URL || '',
  tursoToken: process.env.TURSO_AUTH_TOKEN || '',
  blobToken: process.env.BLOB_READ_WRITE_TOKEN || '',
  sessionHours: Number(process.env.SESSION_HOURS) || 12,
  trustProxy: process.env.TRUST_PROXY || (isServerless ? '1' : ''),
  cookieSecure: process.env.COOKIE_SECURE || '',
  adminUser: (process.env.ADMIN_USERNAME || 'admin').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  // Vercel membatasi isi permintaan sekitar 4,5 MB, jadi batas unggahan dibuat 4 MB.
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 4,
};
