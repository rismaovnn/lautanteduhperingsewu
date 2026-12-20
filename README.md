# Dealer Yamaha Lampung: website + panel admin

Website dealer (Lautan Teduh Pringsewu) dengan panel admin online.
Isi website (motor, harga, foto, promo, popup, kontak, jam buka) disimpan di database
dan diubah lewat halaman **/admin**. Perubahan langsung tampil di website.

## Isi proyek

```
server/    kode server (Express), database SQLite, keamanan, API admin
admin/     tampilan panel admin  (dibuka di /admin/)
public/    website untuk pengunjung (index.html, assets/, robots.txt, sitemap.xml)
data/      database dealer.db (dibuat otomatis)
uploads/   foto yang diunggah lewat admin (dibuat otomatis)
```

## Menjalankan di komputer

Butuh Node.js 18 atau lebih baru.

```bash
npm install
npm start
```

- Website: http://localhost:3000
- Admin:   http://localhost:3000/admin/

Saat pertama kali dijalankan, terminal menampilkan **nama pengguna dan kata sandi admin
pertama**. Catat saat itu juga, kata sandi tidak ditampilkan lagi. Anda diminta menggantinya
begitu masuk. Data awal (57 varian motor, 5 promo, popup, kontak) diisi otomatis.

Lupa kata sandi? Jalankan di server:

```bash
npm run reset-password -- admin
```

## Yang bisa diatur di admin

| Menu | Fungsi |
|---|---|
| Ringkasan | jumlah produk, hal yang perlu dicek (tanpa foto/harga), aktivitas terakhir |
| Produk | tambah, ubah, duplikat, hapus, sembunyikan, urutkan; foto dari unggahan atau alamat gambar; pratinjau kartu |
| Promo | banner promo yang berputar di website |
| Popup | pesan saat website dibuka; opsi "tampilkan ulang" bagi yang pernah menutupnya |
| Pengaturan website | nama, WhatsApp, gelembung chat WhatsApp, blok penawaran dengan checklist ✓, galeri showroom dan bengkel, alamat, peta, jam buka, media sosial, foto utama |
| Akun | ganti kata sandi, tambah atau hapus admin lain |

Foto yang diunggah: PNG, JPG, WEBP, atau GIF, maksimal 5 MB. Kompres dulu foto besar agar website cepat.

## Memasang online (hosting)

Panel admin butuh **server Node.js**. Hosting statis (GitHub Pages, Netlify tanpa fungsi,
hosting HTML biasa) **tidak bisa** dipakai. Pilihan umum:

1. **VPS** (Ubuntu, dsb.): pasang Node 18+, salin proyek, `npm install --omit=dev`, buat `.env`
   dari `.env.example`, jalankan dengan `pm2 start server/index.js --name dealer`,
   lalu pasang HTTPS lewat Nginx atau Caddy yang meneruskan ke `localhost:3000`.
2. **Layanan PaaS** (Railway, Render, Fly.io, dsb.): perintah start `npm start`.
   Wajib memasang **volume/disk permanen** dan mengarahkan `DATA_DIR` dan `UPLOAD_DIR` ke sana.
   Tanpa itu, database dan foto hilang setiap server di-deploy ulang.
3. **Hosting cPanel** yang punya fitur *Setup Node.js App*: arahkan ke `server/index.js`.

Di balik proxy/HTTPS, isi `TRUST_PROXY=1` di `.env`. **Gunakan HTTPS**: tanpa HTTPS, kata sandi
dan cookie login bisa disadap. Setelah punya domain, ganti `www.domainanda.com` di
`public/robots.txt` dan `public/sitemap.xml`.

## Cadangan (backup)

Salin folder **`data/`** (berkas `dealer.db`, `dealer.db-wal`, `dealer.db-shm`) dan folder
**`uploads/`**. Paling aman dilakukan saat server dimatikan sebentar. Lakukan rutin, misalnya mingguan.

## Keamanan yang sudah ada

- Kata sandi disimpan ter-hash (bcrypt). Akun baru wajib mengganti kata sandi bawaan.
- Cookie login `HttpOnly` dan `SameSite=Strict`; setiap perubahan data memakai token CSRF
  dan pemeriksaan asal permintaan.
- Login dibatasi 8 percobaan gagal per 15 menit (per alamat IP dan per nama pengguna).
- Semua input divalidasi di server; alamat link hanya `http(s)` atau hasil unggahan.
- Unggahan diperiksa isi file sebenarnya (bukan sekadar nama), SVG ditolak, nama file acak.
- Halaman admin memakai CSP ketat (hanya skrip dari server sendiri), tidak bisa di-iframe,
  dan tidak diindeks mesin pencari.
- Folder `server/`, `data/`, dan berkas `.env` tidak bisa diakses dari browser.

## Batasan yang perlu diketahui

- Satu server dan satu database SQLite: cocok untuk satu dealer, bukan untuk banyak server sekaligus.
- Pembatas percobaan login tersimpan di memori, sehingga ter-reset saat server dimulai ulang.
- Belum ada verifikasi dua langkah dan belum ada pemulihan kata sandi lewat email
  (gunakan `npm run reset-password`).
- Foto yang dihapus dari produk tidak otomatis dihapus dari folder `uploads/`.
- Website publik masih memuat Tailwind, Font Awesome, dan font Google dari internet (CDN),
  seperti sebelumnya.

## Catatan pembaruan: logo, penawaran, galeri

- Logo memakai lockup dua baris **LAUTAN TEDUH / PRINGSEWU** (file di `public/assets/img/logo.png` dan `logo-putih.png`).
- Blok penawaran dan galeri otomatis tampil dengan isi bawaan, juga pada database lama.
- **Database lama tidak ikut diubah otomatis.** Judul promo pertama ("DP Ringan, Cicilan Bersahabat")
  masih ada sampai Anda mengubahnya di menu **Promo**. Pada database baru, teksnya sudah yang terbaru.
