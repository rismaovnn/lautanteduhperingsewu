'use strict';
const path = require('path');
const root = path.join(__dirname, '..');
require('dotenv').config({ path: path.join(root, '.env') });

const abs = (p, def) => path.resolve(root, p || def);

module.exports = {
  root,
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  publicDir: path.join(root, 'public'),
  adminDir: path.join(root, 'admin'),
  // Letakkan DATA_DIR dan UPLOAD_DIR di penyimpanan permanen (volume) saat hosting.
  dataDir: abs(process.env.DATA_DIR, 'data'),
  uploadDir: abs(process.env.UPLOAD_DIR, 'uploads'),
  sessionHours: Number(process.env.SESSION_HOURS) || 12,
  trustProxy: process.env.TRUST_PROXY || '',
  cookieSecure: process.env.COOKIE_SECURE || '', // 'true' | 'false' | '' (otomatis)
  adminUser: (process.env.ADMIN_USERNAME || 'admin').trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 5,
};
