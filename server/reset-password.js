'use strict';
// Pemakaian:  npm run reset-password -- <nama_pengguna> [kata_sandi_baru]
// Untuk database online (Turso), jalankan dengan TURSO_DATABASE_URL dan TURSO_AUTH_TOKEN terisi (di .env).
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { init, get, run, log } = require('./db');

(async () => {
  const [username, given] = process.argv.slice(2);
  if (!username) { console.error('Pemakaian: npm run reset-password -- <nama_pengguna> [kata_sandi_baru]'); process.exit(1); }
  await init();
  const user = await get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) { console.error(`Pengguna "${username}" tidak ditemukan.`); process.exit(1); }
  if (given && given.length < 10) { console.error('Kata sandi minimal 10 karakter.'); process.exit(1); }
  const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const password = given || Array.from(crypto.randomBytes(16), (x) => abc[x % abc.length]).join('');
  await run('UPDATE users SET password_hash = ?, must_change = ? WHERE id = ?', [bcrypt.hashSync(password, 12), given ? 0 : 1, user.id]);
  await run('DELETE FROM sessions WHERE user_id = ?', [user.id]);
  await log(user.username, 'Kata sandi direset lewat server');
  console.log(`Kata sandi "${user.username}" sudah direset.${given ? '' : '\nKata sandi baru: ' + password + '\n(Anda akan diminta menggantinya saat masuk.)'}`);
  process.exit(0);
})().catch((e) => { console.error('Gagal:', e.message); process.exit(1); });
