'use strict';
// Penyimpanan foto unggahan:
//  - lokal  : folder uploads/  (alamat /uploads/nama-file)
//  - online : Vercel Blob (bila BLOB_READ_WRITE_TOKEN terisi), alamat https://...
const fs = require('fs');
const path = require('path');
const cfg = require('./config');

const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

async function saveImage(name, buffer, ext) {
  if (cfg.blobToken) {
    const { put } = require('@vercel/blob');
    const r = await put('uploads/' + name, buffer, { access: 'public', token: cfg.blobToken, contentType: MIME[ext], addRandomSuffix: false });
    return r.url;
  }
  if (cfg.isServerless) {
    const e = new Error('Penyimpanan foto belum disiapkan. Buat Vercel Blob (tipe Public) dan hubungkan ke proyek ini. Lihat README.');
    e.status = 500;
    throw e;
  }
  fs.mkdirSync(cfg.uploadDir, { recursive: true });
  fs.writeFileSync(path.join(cfg.uploadDir, name), buffer, { flag: 'wx' });
  return `/uploads/${name}`;
}

module.exports = { saveImage };
