'use strict';
// Nilai bawaan yang dipakai bila database belum punya pengaturan tersebut.
const WA_BUBBLE_DEFAULT = { enabled: true, title: 'Promo Bulan Ini', text: 'Hubungi Sales Counter, chat sekarang' };

const OFFER_DEFAULT = {
  enabled: true,
  eyebrow: 'Pembelian Mudah',
  headline: ['MELAYANI PEMBELIAN', 'CASH DAN KREDIT', 'DENGAN HARGA TERBAIK'],
  items: [
    'Pembayaran Bisa COD (Motor Sampai di Rumah)',
    'Melayani Pembelian Tunai dan Kredit',
    'Persyaratan Mudah (Cukup KTP & KK)',
    'Bebas Konsultasi, Dibantu Sampai ACC',
    'Dokumen STNK / PLAT / BPKB Diantar Sampai Rumah',
  ],
  ctaText: 'Chat Sales Sekarang',
  ctaMessage: 'Halo Admin, saya ingin tanya pembelian motor Yamaha secara cash atau kredit.',
};

const GALLERY_DEFAULT = [
  { image: 'assets/img/galeri-showroom.webp', title: 'Showroom Lautan Teduh Pringsewu', caption: 'Unit Yamaha terbaru bisa dilihat langsung' },
  { image: 'assets/img/galeri-bengkel-1.webp', title: 'Bengkel Resmi Yamaha', caption: 'Teknisi berseragam Yamaha melayani service' },
  { image: 'assets/img/galeri-bengkel-2.webp', title: 'Area Administrasi Bengkel', caption: 'Pendaftaran service dan administrasi pelanggan' },
];

module.exports = { WA_BUBBLE_DEFAULT, OFFER_DEFAULT, GALLERY_DEFAULT };
