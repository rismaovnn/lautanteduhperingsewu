'use strict';
// Server lokal / VPS: node server/index.js
const cfg = require('./config');
const { init, takeFirstAdmin } = require('./db');
const app = require('./app');

init().then(() => {
  const firstAdmin = takeFirstAdmin();
  app.listen(cfg.port, () => {
    console.log(`\nDealer Yamaha Lampung berjalan di http://localhost:${cfg.port}`);
    console.log(`Panel admin:               http://localhost:${cfg.port}/admin/`);
    console.log(`Database: ${cfg.tursoUrl ? 'Turso (online)' : 'file lokal data/dealer.db'} | Foto: ${cfg.blobToken ? 'Vercel Blob' : 'folder uploads/'}`);
    if (firstAdmin) {
      console.log('\n================ AKUN ADMIN PERTAMA ================');
      console.log(` Nama pengguna : ${firstAdmin.username}`);
      console.log(` Kata sandi    : ${firstAdmin.generated ? firstAdmin.password : '(sesuai ADMIN_PASSWORD di .env)'}`);
      if (firstAdmin.generated) console.log(' Catat sekarang, kata sandi ini tidak ditampilkan lagi.\n Anda akan diminta menggantinya saat pertama masuk.');
      console.log('====================================================\n');
    }
  });
}).catch((e) => {
  console.error('\nServer gagal dimulai:', e.message, '\n');
  process.exit(1);
});
