#!/usr/bin/env node
/* =====================================================================
   Ambil pilihan warna motor dari yamaha-motor.co.id dan tulis ke
   assets/js/colors.js (dan public/assets/js/colors.js).

   Pakai (butuh Node 18+ dan internet), dari folder proyek:
     node tools/fetch-colors.js
   Opsi:
     --data server/seed.json     sumber daftar produk (default)
     --only "GEAR 125"           hanya produk yang namanya mengandung teks ini
     --html file.html --url https://www.yamaha-motor.co.id/product/gear-125/
                                 uji parser pada halaman yang sudah disimpan
   ===================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_DIR = 'https://www.yamaha-motor.co.id/uploads/products/new_product_model_image/';
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#039;|&apos;/g, "'").replace(/&quot;/g, '"').trim();

// Satu halaman produk -> [{ variant, colors: [{ name, hex, image }] }]
function parsePage(html, pageUrl) {
  const names = [...html.matchAll(/class="sec2-version-txt">\s*([^<]*?)\s*<\/p>/g)].map((m) => decode(m[1]));
  const starts = [...html.matchAll(/<div id="sec2-div(\d+)" class="sec2-div[^"]*">/g)];
  const end = html.indexOf('</section>', starts.length ? starts[0].index : 0);
  const out = [];
  starts.forEach((m, k) => {
    const block = html.slice(m.index, k + 1 < starts.length ? starts[k + 1].index : (end > 0 ? end : html.length));
    const images = [...block.matchAll(/<img[^>]*class="[^"]*sec2-swiper-img[^"]*"[^>]*src="([^"]+)"/g)].map((x) => {
      const src = decode(x[1]);
      if (/^https?:\/\//.test(src)) return src;
      if (src.startsWith('/')) return new URL(src, pageUrl).href;
      return IMG_DIR + path.basename(decodeURIComponent(src)); // halaman tersimpan offline
    });
    const colors = [...block.matchAll(/<div[^>]*class="sec2-color-div[^"]*"[^>]*style="[^"]*background-color:\s*([^;"]+)[^"]*"[^>]*data-src="([^"]*)"/g)]
      .map((x, i) => ({ name: decode(x[2]), hex: x[1].trim(), image: images[i] || '' }));
    if (colors.length) out.push({ variant: names[Number(m[1])] || names[k] || '', colors });
  });
  return out;
}

// Pilih varian halaman yang cocok untuk satu produk
function pick(variants, product) {
  if (!variants.length) return null;
  if (variants.length === 1) return variants[0];
  const n = norm(product.name);
  const exact = variants.find((v) => norm(v.variant) === n);
  if (exact) return exact;
  const part = variants.filter((v) => v.variant && (n.includes(norm(v.variant)) || norm(v.variant).includes(n)));
  return part.length === 1 ? part[0] : null;
}

const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const q = (s) => JSON.stringify(s);

function render(map, skipped) {
  const rows = Object.entries(map).map(([name, cols]) =>
    `  ${q(name)}: [\n${cols.map((c) => `    { name: ${q(c.name)}, hex: ${q(c.hex)}${c.image ? `, image: ${q(c.image)}` : ''} }`).join(',\n')}\n  ]`);
  return `/* =====================================================================
   PILIHAN WARNA PRODUK — dibuat otomatis oleh tools/fetch-colors.js
   dari yamaha-motor.co.id. Kunci = nama produk. Boleh diedit manual:
   { name: "Dull Blue", hex: "#b0d4ea", image: "URL foto motor warna itu" }
   Produk yang tidak tercantum tetap tampil normal.${skipped.length ? `\n   Belum terisi (varian tidak cocok otomatis): ${skipped.join(', ')}` : ''}
   ===================================================================== */
const PRODUCT_COLORS = {
${rows.join(',\n')}
};
`;
}

async function main() {
  const htmlFile = arg('--html');
  if (htmlFile) { // mode uji
    const v = parsePage(fs.readFileSync(htmlFile, 'utf8'), arg('--url') || 'https://www.yamaha-motor.co.id/');
    console.log(JSON.stringify(v, null, 2));
    return;
  }
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, arg('--data') || 'server/seed.json'), 'utf8'));
  const only = arg('--only');
  const products = (data.PRODUCTS || data).filter((p) => p.url && /yamaha-motor\.co\.id\/product\//.test(p.url) && (!only || p.name.toLowerCase().includes(only.toLowerCase())));
  const pages = new Map();
  const map = {}, skipped = [];
  for (const p of products) {
    if (!pages.has(p.url)) {
      try {
        const res = await fetch(p.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; DealerYamahaLampung/1.0)', 'Accept-Language': 'id' } });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        pages.set(p.url, parsePage(await res.text(), p.url));
      } catch (e) { console.warn(`! ${p.url}: ${e.message}`); pages.set(p.url, []); }
      await new Promise((r) => setTimeout(r, 400));
    }
    const v = pick(pages.get(p.url), p);
    if (v) { map[p.name] = v.colors; console.log(`✓ ${p.name}: ${v.colors.map((c) => c.name).join(', ')}`); }
    else { skipped.push(p.name); console.log(`- ${p.name}: dilewati (varian tidak cocok / halaman kosong)`); }
  }
  const out = render(map, skipped);
  for (const f of ['assets/js/colors.js', 'public/assets/js/colors.js']) {
    if (fs.existsSync(path.join(ROOT, path.dirname(f)))) fs.writeFileSync(path.join(ROOT, f), out);
  }
  console.log(`\nSelesai: ${Object.keys(map).length} produk berwarna, ${skipped.length} dilewati.`);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { parsePage, pick, render };
