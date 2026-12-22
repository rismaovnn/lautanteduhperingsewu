# Dealer Yamaha Lampung: website + panel admin

Website dealer (Lautan Teduh Pringsewu) dengan panel admin online. Isi website (motor, harga, foto,
promo, popup, penawaran, galeri, kontak, jam buka) disimpan di database dan diubah lewat halaman **/admin**.
Perubahan langsung tampil di website.

Kode yang sama bisa dijalankan dengan dua cara:

| | Database | Foto unggahan |
|---|---|---|
| **Lokal / VPS** (otomatis) | file `data/dealer.db` | folder `uploads/` |
| **Vercel** (otomatis saat di Vercel) | **Turso** (SQLite online) | **Vercel Blob** |

## Isi proyek

```
api/         pintu masuk fungsi Vercel
server/      kode server (Express), database, keamanan, API admin
public/      website (index.html, assets/) dan halaman admin (public/admin/)
data/        database lokal (dibuat otomatis, hanya mode lokal)
uploads/     foto unggahan lokal (hanya mode lokal)
vercel.json  pengaturan Vercel
```

## Pilihan warna motor

Setiap motor bisa punya pilihan warna (tombol **Pilih Warna** di detail produk). Isi lewat **/admin > Produk > Ubah**,
bagian **Pilihan warna**: kode warna, nama, dan foto motor untuk warna itu (opsional, maksimal 12 warna).
Produk yang warnanya belum diisi di admin memakai data cadangan di `assets/js/colors.js`, yang bisa dibuat otomatis
dari yamaha-motor.co.id dengan `node tools/fetch-colors.js`.

## A. Menjalankan di komputer

Butuh Node.js 18 atau lebih baru (di Vercel, versi diatur lewat "engines" di package.json; ikuti versi yang disarankan Vercel).

```bash
npm install
npm start
```

- Website: http://localhost:3000
- Admin:   http://localhost:3000/admin/

Saat pertama dijalankan, terminal menampilkan **nama pengguna dan kata sandi admin pertama** (hanya sekali).
Anda diminta menggantinya begitu masuk. Data awal (57 varian motor, promo, popup, kontak) diisi otomatis.

Lupa kata sandi?

```bash
npm run reset-password -- admin
```

Database lama dari versi sebelumnya (`data/dealer.db`) tetap bisa dipakai tanpa diubah.

## B. Memasang di Vercel

Di Vercel disk bersifat sementara, jadi database dan foto harus disimpan online. Langkahnya:

**1. Buat database Turso** (turso.tech)
- Buat database baru, pilih lokasi terdekat dengan pengunjung Anda.
- Salin **URL** database (berbentuk `libsql://nama-db.turso.io`) dan buat **token** (Generate token).

**2. Unggah proyek ke GitHub**
- Jangan unggah file `.env` (sudah dikecualikan oleh `.gitignore`).

**3. Buat proyek di Vercel**
- Add New > Project > pilih repositori tadi. Pengaturan build sudah ada di `vercel.json`.

**4. Isi Environment Variables** (Settings > Environment Variables)

| Nama | Isi |
|---|---|
| `TURSO_DATABASE_URL` | URL database Turso |
| `TURSO_AUTH_TOKEN` | token Turso |
| `ADMIN_USERNAME` | misalnya `admin` |
| `ADMIN_PASSWORD` | kata sandi admin pertama, **minimal 10 karakter** |

**5. Siapkan penyimpanan foto**
- Di proyek Vercel: tab Storage > Create > **Blob**, pilih akses **Public**, lalu hubungkan ke proyek.
  Variabel `BLOB_READ_WRITE_TOKEN` terisi otomatis.

**6. Deploy** (atau Redeploy bila variabel ditambahkan setelah deploy pertama), lalu buka `/admin/`.
Database Turso yang masih kosong diisi data awal otomatis pada akses pertama.

### Yang perlu Anda ketahui di Vercel

- **Ketentuan paket.** Paket Hobby Vercel diperuntukkan penggunaan pribadi non-komersial. Website dealer termasuk
  komersial, jadi periksa ketentuan terbaru dan kemungkinan perlu paket berbayar.
- **Jeda tampil.** Data website di-cache CDN sekitar 15 detik, jadi perubahan di admin bisa butuh beberapa detik
  sebelum terlihat oleh pengunjung.
- **Batas foto 4 MB** (batas isi permintaan Vercel). Kompres foto besar dulu.
- **Foto lama.** Foto yang tersimpan di `uploads/` komputer Anda (alamat `/uploads/...`) tidak ikut ke Vercel.
  Unggah ulang lewat admin, atau pakai foto dengan alamat `https://`.
- **Memindahkan data lokal ke Turso.** Turso CLI bisa membuat database dari file SQLite
  (lihat dokumentasi Turso, opsi `--from-file`) memakai `data/dealer.db`. Atau isi ulang lewat admin.
- **Reset kata sandi di Vercel.** Di komputer Anda, isi `.env` dengan `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN`,
  lalu jalankan `npm run reset-password -- admin`.
- Batas gratis Turso dan Vercel Blob bisa berubah. Cek halaman harga masing-masing.

## C. Memasang di VPS atau hosting Node.js lain

Pasang Node 18+, `npm install --omit=dev`, buat `.env` dari `.env.example`, jalankan
`pm2 start server/index.js --name dealer`, lalu pasang HTTPS (Nginx atau Caddy) yang meneruskan ke
`localhost:3000`. Arahkan `DATA_DIR` dan `UPLOAD_DIR` ke disk permanen. Di balik proxy, isi `TRUST_PROXY=1`.

## Yang bisa diatur di admin

| Menu | Fungsi |
|---|---|
| Ringkasan | jumlah produk, hal yang perlu dicek, aktivitas terakhir |
| Produk | tambah, ubah, duplikat, hapus, sembunyikan, urutkan; foto dari unggahan atau alamat gambar |
| Promo | banner promo yang berputar di website |
| Popup | pesan saat website dibuka; opsi "tampilkan ulang" |
| Pengaturan website | nama, WhatsApp, gelembung chat, blok penawaran dengan checklist, galeri foto, alamat, peta, jam buka, media sosial, foto utama |
| Akun | ganti kata sandi, tambah atau hapus admin |

## Keamanan yang sudah ada

- Kata sandi ter-hash (bcrypt). Akun baru dengan kata sandi bawaan wajib menggantinya.
- Cookie login `HttpOnly` dan `SameSite=Strict`; perubahan data memakai token CSRF dan pemeriksaan asal permintaan.
- Login dibatasi 8 percobaan gagal per 15 menit (per IP dan per nama pengguna), **disimpan di database** sehingga
  tetap berlaku walau server dimulai ulang atau berpindah instance.
- Input divalidasi di server; link hanya `http(s)` atau hasil unggahan; unggahan diperiksa isi aslinya, SVG ditolak.
- Halaman admin memakai CSP ketat, tidak bisa di-iframe, dan tidak diindeks mesin pencari.

## Batasan

- Belum ada verifikasi dua langkah dan belum ada pemulihan kata sandi lewat email.
- Foto yang dihapus dari produk tidak otomatis dihapus dari penyimpanan.
- Website publik masih memuat Tailwind, Font Awesome, dan font Google dari internet (CDN).
