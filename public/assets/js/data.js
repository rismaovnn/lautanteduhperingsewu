/* =====================================================================
   DATA WEBSITE — Dealer Yamaha Lampung
   ---------------------------------------------------------------------
   Semua konten yang sering diperbarui ada di file ini:
   1. SITE     → identitas dealer, kontak, alamat, jam operasional, sosmed
   2. PRODUCTS → daftar motor (tambah/hapus cukup salin satu objek)
   3. PROMOS   → banner promo di slider
   4. POPUP    → popup informasi yang muncul saat website dibuka
   Tidak perlu mengubah index.html atau main.js.
   ===================================================================== */

const SITE = {
  name: "Dealer Yamaha Lampung",
  tagline: "Sales • Service • Sparepart",

  // Nomor WhatsApp format internasional (tanpa +, tanpa 0 di depan)
  whatsapp: "6281264799451",
  phoneDisplay: "0812-6479-9451",
  waDefaultMessage: "Halo Admin Dealer Yamaha Lampung, saya ingin bertanya tentang motor Yamaha.",

  // ⚠️ Ganti dengan alamat lengkap dealer
  address: "Bandar Lampung, Provinsi Lampung",
  // Teks pencarian Google Maps (nama dealer + kota, atau alamat lengkap)
  mapsQuery: "Dealer Yamaha Bandar Lampung",

  hours: [
    { day: "Senin – Sabtu", time: "08.00 – 17.00 WIB" },
    { day: "Minggu & Libur", time: "08.00 – 14.00 WIB" }
  ],

  social: {
    instagram: "#",
    facebook: "#",
    tiktok: "#",
    youtube: "#"
  },

  // Foto (opsional). Taruh file di assets/img lalu isi path-nya.
  // Jika dikosongkan, website menampilkan ilustrasi bawaan.
  // true = pakai foto produk dari folder assets/img/products (hasil script download)
  useLocalImages: false,

  offer: {"enabled": true, "eyebrow": "Pembelian Mudah", "headline": ["MELAYANI PEMBELIAN", "CASH DAN KREDIT", "DENGAN HARGA TERBAIK"], "items": ["Pembayaran Bisa COD (Motor Sampai di Rumah)", "Melayani Pembelian Tunai dan Kredit", "Persyaratan Mudah (Cukup KTP & KK)", "Bebas Konsultasi, Dibantu Sampai ACC", "Dokumen STNK / PLAT / BPKB Diantar Sampai Rumah"], "ctaText": "Chat Sales Sekarang", "ctaMessage": "Halo Admin, saya ingin tanya pembelian motor Yamaha secara cash atau kredit."},
  gallery: [{"image": "assets/img/galeri-showroom.webp", "title": "Showroom Lautan Teduh Pringsewu", "caption": "Unit Yamaha terbaru bisa dilihat langsung"}, {"image": "assets/img/galeri-bengkel-1.webp", "title": "Bengkel Resmi Yamaha", "caption": "Teknisi berseragam Yamaha melayani service"}, {"image": "assets/img/galeri-bengkel-2.webp", "title": "Area Administrasi Bengkel", "caption": "Pendaftaran service dan administrasi pelanggan"}],
  waBubble: { enabled: true, title: "Promo Bulan Ini", text: "Hubungi Sales Counter, chat sekarang" },
  heroImage: "assets/img/hero-dealer.webp",
  aboutImage: ""   // contoh: "assets/img/dealer-lama.webp"
};

/* ---------------------------------------------------------------------
   PRODUK — disamakan dengan katalog yamaha-lampung.com (varian, foto, harga OTR Lampung)
   category : "maxi" | "classy" | "matic" | "sport" | "offroad" | "moped"
   series   : nama model induk (dipakai untuk menghitung jumlah model)
   price    : harga OTR Lampung (angka tanpa titik). Bila di situs tertulis "OTR Lampung
              Mulai", item diberi priceLabel "Harga OTR Lampung mulai dari".
   image    : URL foto dari yamaha-lampung.com. Untuk foto lokal, jalankan
              npm run foto lalu set SITE.useLocalImages = true (otomatis).
   url      : halaman produk di situs resmi Yamaha (tombol "Situs Resmi").
   Menambah produk: salin satu objek, ubah isinya. Urutan di sini = urutan tampil.
   --------------------------------------------------------------------- */
const PRODUCTS = [
  { name: "NMAX NEO VERSION", series: "NMAX", category: "maxi", cc: 155, price: 35881000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778057650.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX NEO SPC LIVERY", series: "NMAX", category: "maxi", cc: 155, price: 36281000, badge: "SPC Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778647780.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX NEO S VERSION", series: "NMAX", category: "maxi", cc: 155, price: 37031200, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778057562.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX NEO S SPC LIVERY", series: "NMAX", category: "maxi", cc: 155, price: 37431200, badge: "SPC Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778659409.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX TURBO", series: "NMAX", category: "maxi", cc: 155, price: 40800000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778057751.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX TURBO TECH MAX", series: "NMAX", category: "maxi", cc: 155, price: 46393000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778057875.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX TURBO TECH MAX SPC LIVERY", series: "NMAX", category: "maxi", cc: 155, price: 46893300, badge: "SPC Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778659480.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "NMAX TURBO TECH MAX ULTIMATE", series: "NMAX", category: "maxi", cc: 155, price: 48895000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778120804.png",
    url: "https://www.yamaha-motor.co.id/product/nmax-turbo/",
    desc: "Generasi terbaru NMAX dengan mode berkendara Turbo, fitur konektivitas, dan desain lebih modern." },
  { name: "XMAX SPC LIVERY", series: "XMAX", category: "maxi", cc: 250, price: 72000000, badge: "SPC Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778659571.png",
    url: "https://www.yamaha-motor.co.id/product/xmax-connected/",
    desc: "Skutik premium 250cc untuk touring dan harian, kabin lega, fitur lengkap, dan kenyamanan kelas atas." },
  { name: "XMAX 250 CONNECTED", series: "XMAX", category: "maxi", cc: 250, price: 72000000, badge: "Premium",
    image: "https://www.yamaha-lampung.com/images/produk_1778061108.png",
    url: "https://www.yamaha-motor.co.id/product/xmax-connected/",
    desc: "Skutik premium 250cc untuk touring dan harian, kabin lega, fitur lengkap, dan kenyamanan kelas atas." },
  { name: "XMAX 250 TECH MAX", series: "XMAX", category: "maxi", cc: 250, price: 77450000, badge: "Premium",
    image: "https://www.yamaha-lampung.com/images/produk_1775917730.png",
    url: "https://www.yamaha-motor.co.id/product/xmax-connected/",
    desc: "Skutik premium 250cc untuk touring dan harian, kabin lega, fitur lengkap, dan kenyamanan kelas atas." },
  { name: "ALL NEW AEROX 155", series: "AEROX", category: "maxi", cc: 155, price: 29990000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781231153.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "ALL NEW AEROX 155 CYBERCITY", series: "AEROX", category: "maxi", cc: 155, price: 30300000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781231203.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA", series: "AEROX", category: "maxi", cc: 155, price: 33320000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060053.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA CYBERCITY NON ABS", series: "AEROX", category: "maxi", cc: 155, price: 33870000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060122.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA CYBERCITY ABS", series: "AEROX", category: "maxi", cc: 155, price: 38175000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060197.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA TURBO", series: "AEROX", category: "maxi", cc: 155, price: 44330000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060275.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA TURBO 70TH LIVERY", series: "AEROX", category: "maxi", cc: 155, price: 44730000, badge: "70th Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778647652.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "AEROX ALPHA TURBO ULTIMATE", series: "AEROX", category: "maxi", cc: 155, price: 46510000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060348.png",
    url: "https://www.yamaha-motor.co.id/product/aerox-alpha/",
    desc: "Aerox generasi terbaru dengan desain agresif, mesin 155cc VVA, dan fitur untuk pengendara muda." },
  { name: "LEXI LX 155 CONNECTED", series: "LEXI", category: "maxi", cc: 155, price: 28030000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778058203.png",
    url: "https://www.yamaha-motor.co.id/product/lexi-lx-155/",
    desc: "Skutik 155cc yang ringkas dan lincah dengan dek rata, cocok untuk mobilitas harian di kota." },
  { name: "LEXI LX 155 S CONNECTED", series: "LEXI", category: "maxi", cc: 155, price: 29840000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778058108.png",
    url: "https://www.yamaha-motor.co.id/product/lexi-lx-155/",
    desc: "Skutik 155cc yang ringkas dan lincah dengan dek rata, cocok untuk mobilitas harian di kota." },
  { name: "LEXI LX 155 CONNECTED ABS", series: "LEXI", category: "maxi", cc: 155, price: 32570000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778058263.png",
    url: "https://www.yamaha-motor.co.id/product/lexi-lx-155/",
    desc: "Skutik 155cc yang ringkas dan lincah dengan dek rata, cocok untuk mobilitas harian di kota." },
  { name: "GRAND FILANO HYBRID NEO", series: "GRAND FILANO", category: "classy", cc: 125, price: 29898900, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1791424245.png",
    url: "https://www.yamaha-motor.co.id/product/grand-filano/",
    desc: "Skutik elegan bergaya Eropa dengan mesin Blue Core Hybrid 125cc, Smart Key, dan bagasi 27 liter." },
  { name: "GRAND FILANO HYBRID LUX", series: "GRAND FILANO", category: "classy", cc: 125, price: 30694000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778058368.png",
    url: "https://www.yamaha-motor.co.id/product/grand-filano/",
    desc: "Skutik elegan bergaya Eropa dengan mesin Blue Core Hybrid 125cc, Smart Key, dan bagasi 27 liter." },
  { name: "FAZZIO HYBRID", series: "FAZZIO", category: "classy", cc: 125, price: 23060000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781230977.png",
    url: "https://www.yamaha-motor.co.id/product/fazzio/",
    desc: "Skutik bergaya klasik modern dengan mesin Blue Core Hybrid 125cc yang irit dan responsif." },
  { name: "FAZZIO SUNSET BLUE", series: "FAZZIO", category: "classy", cc: 125, price: 23390000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1789704981.png",
    url: "https://www.yamaha-motor.co.id/product/fazzio/",
    desc: "Skutik bergaya klasik modern dengan mesin Blue Core Hybrid 125cc yang irit dan responsif." },
  { name: "FAZZIO HYBRID NEO", series: "FAZZIO", category: "classy", cc: 125, price: 24615000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778059634.png",
    url: "https://www.yamaha-motor.co.id/product/fazzio/",
    desc: "Skutik bergaya klasik modern dengan mesin Blue Core Hybrid 125cc yang irit dan responsif." },
  { name: "FAZZIO HYBRID LUX", series: "FAZZIO", category: "classy", cc: 125, price: 25760000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778059930.png",
    url: "https://www.yamaha-motor.co.id/product/fazzio/",
    desc: "Skutik bergaya klasik modern dengan mesin Blue Core Hybrid 125cc yang irit dan responsif." },
  { name: "FAZZIO STARRY NIGHT", series: "FAZZIO", category: "classy", cc: 125, price: 26265000, badge: "Special Edition",
    image: "https://www.yamaha-lampung.com/images/produk_1778645150.png",
    url: "https://www.yamaha-motor.co.id/product/fazzio/",
    desc: "Skutik bergaya klasik modern dengan mesin Blue Core Hybrid 125cc yang irit dan responsif." },
  { name: "G ULTIMA HYBRID", series: "GEAR ULTIMA", category: "matic", cc: 125, price: 21600000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778055652.png",
    url: "https://www.yamaha-motor.co.id/product/gear-ultima/",
    desc: "Matic 125cc tangguh dan praktis untuk kerja maupun usaha, dengan teknologi hybrid yang efisien." },
  { name: "G ULTIMA HYBRID SOLID", series: "GEAR ULTIMA", category: "matic", cc: 125, price: 22020000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1781230739.png",
    url: "https://www.yamaha-motor.co.id/product/gear-ultima/",
    desc: "Matic 125cc tangguh dan praktis untuk kerja maupun usaha, dengan teknologi hybrid yang efisien." },
  { name: "G ULTIMA HYBRID S", series: "GEAR ULTIMA", category: "matic", cc: 125, price: 22900000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781230698.png",
    url: "https://www.yamaha-motor.co.id/product/gear-ultima/",
    desc: "Matic 125cc tangguh dan praktis untuk kerja maupun usaha, dengan teknologi hybrid yang efisien." },
  { name: "G ULTIMA HYBRID SMART", series: "GEAR ULTIMA", category: "matic", cc: 125, price: 23935000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781230778.png",
    url: "https://www.yamaha-motor.co.id/product/gear-ultima/",
    desc: "Matic 125cc tangguh dan praktis untuk kerja maupun usaha, dengan teknologi hybrid yang efisien." },
  { name: "GEAR 125", series: "GEAR 125", category: "matic", cc: 125, price: 20495000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778121457.png",
    url: "https://www.yamaha-motor.co.id/product/gear-125/",
    desc: "Matic serbaguna 125cc dengan dek lega dan fitur praktis untuk aktivitas harian." },
  { name: "FREEGO 125", series: "FREEGO", category: "matic", cc: 125, price: 23640000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060533.png",
    url: "https://www.yamaha-motor.co.id/product/freego-125/",
    desc: "Matic keluarga dengan bagasi luas, dek rata, dan posisi duduk nyaman." },
  { name: "FREEGO 125 C", series: "FREEGO", category: "matic", cc: 125, price: 25440000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060466.png",
    url: "https://www.yamaha-motor.co.id/product/freego-125/",
    desc: "Matic keluarga dengan bagasi luas, dek rata, dan posisi duduk nyaman." },
  { name: "ALL NEW XRIDE 125", series: "X-RIDE", category: "matic", cc: 125, price: 22225000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778060748.png",
    url: "https://www.yamaha-motor.co.id/product/x-ride/",
    desc: "Matic bergaya adventure 125cc dengan tampilan tangguh untuk jalan kota maupun luar kota." },
  { name: "MIO M3 SP", series: "MIO M3", category: "matic", cc: 125, price: 18560000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062800.png",
    url: "https://www.yamaha-motor.co.id/product/mio-m3/",
    desc: "Matic 125cc ringan, irit, dan mudah dikendarai untuk kebutuhan sehari-hari." },
  { name: "MIO M3 CW", series: "MIO M3", category: "matic", cc: 125, price: 19585000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778063082.png",
    url: "https://www.yamaha-motor.co.id/product/mio-m3/",
    desc: "Matic 125cc ringan, irit, dan mudah dikendarai untuk kebutuhan sehari-hari." },
  { name: "ALL NEW XSR 155", series: "XSR 155", category: "sport", cc: 155, price: 42000000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1775918945.png",
    url: "https://www.yamaha-motor.co.id/product/xsr-155/",
    desc: "Sport heritage bergaya retro modern, mudah dimodifikasi, dengan mesin 155cc VVA." },
  { name: "XSR 155 70TH LIVERY", series: "XSR 155", category: "sport", cc: 155, price: 42225000, badge: "70th Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778659649.png",
    url: "https://www.yamaha-motor.co.id/product/xsr-155/",
    desc: "Sport heritage bergaya retro modern, mudah dimodifikasi, dengan mesin 155cc VVA." },
  { name: "ALL NEW R15 C", series: "R15", category: "sport", cc: 155, price: 43900000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778061675.png",
    url: "https://www.yamaha-motor.co.id/product/all-new-R15-connected/",
    desc: "Sport fairing berbasis DNA balap R-Series dengan mesin 155cc VVA dan handling presisi." },
  { name: "ALL NEW R15 C-ABS", series: "R15", category: "sport", cc: 155, price: 49500000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778061792.png",
    url: "https://www.yamaha-motor.co.id/product/all-new-R15-connected/",
    desc: "Sport fairing berbasis DNA balap R-Series dengan mesin 155cc VVA dan handling presisi." },
  { name: "R15M C-ABS 70TH LIVERY", series: "R15", category: "sport", cc: 155, price: 49500000, badge: "70th Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778659729.png",
    url: "https://www.yamaha-motor.co.id/product/all-new-R15-connected/",
    desc: "Sport fairing berbasis DNA balap R-Series dengan mesin 155cc VVA dan handling presisi." },
  { name: "R 25 ABS", series: "R25", category: "sport", cc: 250, price: 78500000, badge: "Premium",
    image: "https://www.yamaha-lampung.com/images/produk_1778062525.png",
    url: "https://www.yamaha-motor.co.id/product/r25/",
    desc: "Sport fairing 250cc dua silinder untuk pengendara yang menginginkan performa dan gaya balap." },
  { name: "MT 25 ABS", series: "MT-25", category: "sport", cc: 250, price: 69725000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062177.png",
    url: "https://www.yamaha-motor.co.id/product/mt25/",
    desc: "Naked bike 250cc dua silinder dengan karakter torsi kuat dan tampilan agresif." },
  { name: "MT 15", series: "MT-15", category: "sport", cc: 155, price: 43550000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062090.png",
    url: "https://www.yamaha-motor.co.id/product/mt15/",
    desc: "Naked bike 155cc berkarakter Dark Side of Japan, bertenaga dan lincah di perkotaan." },
  { name: "ALL NEW VIXION", series: "VIXION", category: "sport", cc: 155, price: 32035000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062324.png",
    url: "https://www.yamaha-motor.co.id/product/vixion/",
    desc: "Naked sport legendaris yang tangguh dan efisien untuk penggunaan harian." },
  { name: "ALL NEW VIXION R", series: "VIXION", category: "sport", cc: 155, price: 35500000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062387.png",
    url: "https://www.yamaha-motor.co.id/product/vixion/",
    desc: "Naked sport legendaris yang tangguh dan efisien untuk penggunaan harian." },
  { name: "WR 155 R", series: "WR155R", category: "offroad", cc: 155, price: 42900000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1775919044.png",
    url: "https://www.yamaha-motor.co.id/product/wr155r/",
    desc: "Motor trail serbaguna 155cc, siap di jalan raya dan medan tanah." },
  { name: "MX KING 150 CYBERCITY", series: "MX KING", category: "moped", cc: 150, price: 29355000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778121303.png",
    url: "https://www.yamaha-motor.co.id/product/mx-king-150/",
    desc: "Bebek sport 150cc yang kencang dan tangguh, favorit pengendara jarak jauh." },
  { name: "MX KING 150", series: "MX KING", category: "moped", cc: 150, price: 29355000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778061410.png",
    url: "https://www.yamaha-motor.co.id/product/mx-king-150/",
    desc: "Bebek sport 150cc yang kencang dan tangguh, favorit pengendara jarak jauh." },
  { name: "MX KING 70TH LIVERY", series: "MX KING", category: "moped", cc: 150, price: 29555000, badge: "70th Livery", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1778647564.png",
    url: "https://www.yamaha-motor.co.id/product/mx-king-150/",
    desc: "Bebek sport 150cc yang kencang dan tangguh, favorit pengendara jarak jauh." },
  { name: "MX KING 150 PRIMA PRAMAC", series: "MX KING", category: "moped", cc: 150, price: 30455000, badge: "", priceLabel: "Harga OTR Lampung mulai dari",
    image: "https://www.yamaha-lampung.com/images/produk_1781777424.png",
    url: "https://www.yamaha-motor.co.id/product/mx-king-150/",
    desc: "Bebek sport 150cc yang kencang dan tangguh, favorit pengendara jarak jauh." },
  { name: "JUPITER Z CW Fi", series: "JUPITER Z", category: "moped", cc: 115, price: 22850000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778121197.png",
    url: "https://www.yamaha-motor.co.id/product/jupiter-z1/",
    desc: "Motor bebek irit dan bandel untuk kebutuhan harian dan usaha." },
  { name: "VEGA FORCE SW", series: "VEGA FORCE", category: "moped", cc: 115, price: 18600000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778121090.png",
    url: "https://www.yamaha-motor.co.id/product/vega-force/",
    desc: "Motor bebek ekonomis dan tangguh, pilihan termurah di lini Yamaha." },
  { name: "VEGA FORCE CW", series: "VEGA FORCE", category: "moped", cc: 115, price: 20660000, badge: "",
    image: "https://www.yamaha-lampung.com/images/produk_1778062894.png",
    url: "https://www.yamaha-motor.co.id/product/vega-force/",
    desc: "Motor bebek ekonomis dan tangguh, pilihan termurah di lini Yamaha." }
];

const CATEGORIES = {
  all: "Semua",
  maxi: "MAXI",
  classy: "CLASSY",
  matic: "MATIC",
  sport: "SPORT",
  offroad: "OFF-ROAD",
  moped: "MOPED"
};

/* ---------------------------------------------------------------------
   BANNER PROMO (slider otomatis)
   image (opsional): banner jadi (rasio ±21:9). Jika diisi, teks tetap tampil di atasnya.
   --------------------------------------------------------------------- */
const PROMOS = [
  { label: "Promo Pembelian", title: "Melayani Pembelian Cash dan Kredit dengan Harga Terbaik",
    desc: "Bisa COD sampai rumah, syarat mudah cukup KTP & KK, dibantu sampai ACC. Dokumen STNK, plat, dan BPKB diantar ke rumah.",
    cta: "Tanya Pembelian", message: "Halo Admin, saya ingin tanya pembelian motor cash atau kredit.", icon: "fa-hand-holding-dollar", image: "" },
  { label: "Cashback",       title: "Cashback Akhir Tahun",
    desc: "Nikmati potongan harga khusus untuk pembelian unit tertentu selama periode promo berlangsung.",
    cta: "Cek Unit Promo", message: "Halo Admin, saya ingin tahu unit yang dapat cashback.", icon: "fa-sack-dollar", image: "" },
  { label: "Diskon Service", title: "Hemat Perawatan Berkala",
    desc: "Diskon jasa service dan ganti oli Yamalube di bengkel resmi kami. Booking service tanpa antre.",
    cta: "Booking Service", message: "Halo Admin, saya ingin booking service motor Yamaha.", icon: "fa-screwdriver-wrench", image: "" },
  { label: "Event Dealer",   title: "Test Ride Day",
    desc: "Rasakan langsung performa NMAX, Aerox Alpha, hingga XMAX 250 bersama tim sales kami.",
    cta: "Daftar Test Ride", message: "Halo Admin, saya ingin daftar test ride.", icon: "fa-flag-checkered", image: "" },
  { label: "Promo Bulanan",  title: "Spesial Bulan Ini",
    desc: "Hadiah langsung dan aksesoris resmi untuk setiap pembelian unit selama bulan berjalan.",
    cta: "Lihat Promo Bulan Ini", message: "Halo Admin, saya ingin tahu promo bulan ini.", icon: "fa-gift", image: "" }
];

/* ---------------------------------------------------------------------
   POPUP INFORMASI
   Muncul saat website dibuka. Jika pengunjung mencentang
   "Jangan tampilkan lagi hari ini", popup tidak muncul lagi sampai besok.
   Ubah `id` setiap kali isi popup diganti agar semua pengunjung melihatnya lagi.
   --------------------------------------------------------------------- */
const POPUP = {
  enabled: true,
  id: "promo-desember-2026",
  delayMs: 1200,
  image: "", // contoh: "assets/img/popup-promo.webp"
  label: "Promo Spesial",
  title: "Service Gratis untuk Pembelian Unit Baru",
  desc: "Setiap pembelian motor Yamaha bulan ini mendapatkan paket perawatan berkala dan konsultasi gratis dari teknisi bersertifikat kami.",
  ctaText: "Klaim via WhatsApp",
  ctaMessage: "Halo Admin Dealer Yamaha Lampung, saya ingin info promo service gratis untuk pembelian unit baru."
};
