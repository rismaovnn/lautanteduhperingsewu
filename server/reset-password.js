'use strict';
// Pemakaian:  npm run reset-password -- <nama_pengguna> [kata_sandi_baru]
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { db, log } = require('./db');

const [username, given] = process.argv.slice(2);
if (!username) { console.error('Pemakaian: npm run reset-password -- <nama_pengguna> [kata_sandi_baru]'); process.exit(1); }
const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
if (!user) { console.error(`Pengguna "${username}" tidak ditemukan.`); process.exit(1); }
if (given && given.length < 10) { console.error('Kata sandi minimal 10 karakter.'); process.exit(1); }
const abc = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const password = given || Array.from(crypto.randomBytes(16), (x) => abc[x % abc.length]).join('');
db.prepare('UPDATE users SET password_hash = ?, must_change = ? WHERE id = ?').run(bcrypt.hashSync(password, 12), given ? 0 : 1, user.id);
db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
log(user.username, 'Kata sandi direset lewat server');
console.log(`Kata sandi "${user.username}" sudah direset.${given ? '' : '\nKata sandi baru: ' + password + '\n(Anda akan diminta menggantinya saat masuk.)'}`);
