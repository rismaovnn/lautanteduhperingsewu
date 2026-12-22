/* =====================================================================
   Dealer Yamaha Lampung — main.js
   Merender konten dari data.js dan mengatur interaksi halaman.
   ===================================================================== */
(function () {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const rupiah = (n) => "Rp " + new Intl.NumberFormat("id-ID").format(n);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- WhatsApp ---------- */
  const waLink = (message) =>
    `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message || SITE.waDefaultMessage)}`;
  const productMessage = (name) =>
    `Halo Admin Dealer Yamaha Lampung, saya tertarik dengan motor ${name}.`;

  function bindWhatsAppLinks(root = document) {
    $$("[data-wa]", root).forEach((a) => {
      a.href = waLink(a.dataset.waMsg);
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  /* ---------- Ilustrasi garis motor (dipakai bila foto belum diisi) ---------- */
  function bikeArt(category, label = "", cc = "") {
    const type = ["maxi", "classy", "matic"].includes(category) ? "scooter"
      : category === "moped" ? "moped" : category === "offroad" ? "offroad" : "sport";

    const shapes = {
      scooter: `
        <circle class="stroke" cx="78" cy="148" r="34"/><circle class="thin" cx="78" cy="148" r="14"/>
        <circle class="stroke" cx="250" cy="148" r="34"/><circle class="thin" cx="250" cy="148" r="14"/>
        <path class="stroke" d="M40 132 C44 108 66 96 96 96 L124 98 C136 76 168 70 196 76 L204 92"/>
        <path class="stroke" d="M96 96 C112 116 122 124 150 124 L196 124 C214 124 222 112 228 96 L240 46"/>
        <path class="stroke" d="M240 46 L250 148"/><path class="stroke" d="M226 40 L262 34"/>
        <path class="stroke" d="M40 132 L60 132"/><path class="stroke" d="M228 96 C246 92 262 104 268 120"/>
        <path class="thin" d="M130 124 L118 148 L150 148"/>`,
      sport: `
        <circle class="stroke" cx="76" cy="146" r="36"/><circle class="thin" cx="76" cy="146" r="15"/>
        <circle class="stroke" cx="252" cy="146" r="36"/><circle class="thin" cx="252" cy="146" r="15"/>
        <path class="stroke" d="M38 92 C62 84 96 86 122 96"/>
        <path class="stroke" d="M122 96 C132 70 176 62 206 74 L222 98"/>
        <path class="stroke" d="M206 74 C230 64 258 78 270 104 L262 116"/>
        <path class="stroke" d="M76 146 L128 112 L198 112 L252 146"/>
        <path class="stroke" d="M222 98 L252 146"/><path class="stroke" d="M212 66 L230 54"/>
        <path class="thin" d="M128 112 C140 132 176 136 196 124"/>`,
      moped: `
        <circle class="stroke" cx="76" cy="148" r="32"/><circle class="thin" cx="76" cy="148" r="13"/>
        <circle class="stroke" cx="250" cy="148" r="32"/><circle class="thin" cx="250" cy="148" r="13"/>
        <path class="stroke" d="M44 104 C70 92 108 92 132 98"/>
        <path class="stroke" d="M132 98 L150 122 L200 120 C214 116 222 100 226 84 L236 50"/>
        <path class="stroke" d="M236 50 L250 148"/><path class="stroke" d="M222 44 L256 40"/>
        <path class="stroke" d="M76 148 L118 112 L150 122"/><path class="stroke" d="M44 104 L56 128"/>`,
      offroad: `
        <circle class="stroke" cx="74" cy="144" r="38"/><circle class="thin" cx="74" cy="144" r="12"/>
        <circle class="stroke" cx="256" cy="144" r="38"/><circle class="thin" cx="256" cy="144" r="12"/>
        <path class="stroke" d="M40 80 C70 74 104 76 130 86 L196 82"/>
        <path class="stroke" d="M130 86 C140 66 178 60 200 70"/>
        <path class="stroke" d="M74 144 L132 104 L190 104 L214 70"/>
        <path class="stroke" d="M214 70 L256 144"/><path class="stroke" d="M206 54 L232 50"/>
        <path class="stroke" d="M214 70 C236 62 254 74 262 92"/>`
    };

    return `
      <svg class="bike-svg" viewBox="0 0 320 200" role="img" aria-label="${esc(label || "Ilustrasi motor Yamaha")}">
        <text class="ghost" x="160" y="82" text-anchor="middle">${esc(label).toUpperCase().slice(0, 10)}</text>
        <ellipse class="shadow" cx="164" cy="184" rx="130" ry="6"/>
        ${shapes[type]}
        <path class="dim" d="M${type === "sport" ? 76 : 78} 192 L${type === "offroad" ? 256 : 250} 192"/>
        ${cc ? `<text class="label" x="164" y="198" text-anchor="middle">${esc(cc)} CC</text>` : ""}
      </svg>`;
  }

  /* ---------- Konten dari SITE ---------- */
  function renderSiteInfo() {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.mapsQuery)}`;
    const map = $("#mapFrame");
    if (map) map.src = `https://www.google.com/maps?q=${encodeURIComponent(SITE.mapsQuery)}&output=embed`;
    $("#mapsLink").href = mapsUrl;
    $("#infoAddress").textContent = SITE.address;
    $("#footerAddress").textContent = SITE.address;
    $("#infoPhone").textContent = SITE.phoneDisplay;
    $("#footerPhone").textContent = SITE.phoneDisplay;
    $("#infoHours").innerHTML = SITE.hours.map((h) => `<li><span>${esc(h.day)}</span><span>${esc(h.time)}</span></li>`).join("");
    $("#footerHours").textContent = SITE.hours.map((h) => `${h.day}: ${h.time}`).join(" · ");
    $("#year").textContent = new Date().getFullYear();
    const stat = $("#statModels"); if (stat) stat.textContent = new Set(PRODUCTS.map((p) => p.series || p.name)).size;

    const soc = { socInstagram: "instagram", socFacebook: "facebook", socTiktok: "tiktok", socYoutube: "youtube" };
    Object.entries(soc).forEach(([id, key]) => { const el = $("#" + id); if (el && SITE.social[key]) el.href = SITE.social[key]; });

    // Foto hero & tentang (opsional)
    const hero = $("#home");
    if (SITE.heroImage) {
      const img = $("#heroImg");
      img.src = SITE.heroImage; img.alt = "Showroom Lautan Teduh Pringsewu - Dealer Yamaha"; img.hidden = false;
      hero.classList.add("has-photo");
    } else {
      $("#heroArt").innerHTML = bikeArt("maxi", "", "");
    }
    if (SITE.aboutImage) {
      const img = $("#aboutImg");
      img.src = SITE.aboutImage; img.hidden = false; $("#aboutArt").hidden = true;
    } else {
      $("#aboutArt").innerHTML = bikeArt("moped", "Lampung", "");
    }
  }

  /* ---------- Produk ---------- */
  let activeCategory = "all";

  function renderFilters() {
    const bar = $("#productFilter");
    const used = new Set(PRODUCTS.map((p) => p.category));
    const cats = Object.keys(CATEGORIES).filter((c) => c === "all" || used.has(c));
    bar.innerHTML = cats.map((c) => {
      const count = c === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c).length;
      return `<button class="filter-btn" role="tab" id="filter-${c}" data-cat="${c}" aria-selected="${c === activeCategory}">${CATEGORIES[c]}<span class="count">${count}</span></button>`;
    }).join("");
    bar.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-btn");
      if (!btn) return;
      activeCategory = btn.dataset.cat;
      $$(".filter-btn", bar).forEach((b) => b.setAttribute("aria-selected", b === btn));
      renderProducts();
    });
  }

  // Path foto: lokal (assets/img/products/<nama-file>) bila useLocalImages, selain itu URL resmi
  const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function imageSrc(p) {
    if (!p.image) return "";
    if (SITE.useLocalImages) return `assets/img/products/${slugify(p.name)}.png`;
    return p.image;
  }
  // Bila foto gagal dimuat: tampilkan ilustrasi garis SEGERA (tidak ada kotak kosong).
  // Jika foto lokal yang hilang, coba alamat aslinya di latar belakang dan tukar bila berhasil.
  const remoteFailed = new Set();
  window.__imgFallback = function (img) {
    const i = +img.dataset.idx, p = PRODUCTS[i];
    const box = document.createElement("div");
    box.className = "bike-art";
    box.innerHTML = bikeArt(p.category, p.name, p.cc);
    img.replaceWith(box);
    if (SITE.useLocalImages && p.image && !remoteFailed.has(i)) {
      const probe = new Image();
      probe.onload = () => {
        if (!box.isConnected) return;
        const real = document.createElement("img");
        real.src = p.image; real.alt = "Yamaha " + p.name; real.dataset.idx = i;
        real.width = 640; real.height = 440; real.decoding = "async";
        box.replaceWith(real);
      };
      probe.onerror = () => remoteFailed.add(i);
      probe.src = p.image;
    }
  };
  function productMedia(p, i) {
    const src = imageSrc(p);
    return src
      ? `<img src="${esc(src)}" alt="Yamaha ${esc(p.name)}" data-idx="${i}" onerror="__imgFallback(this)" loading="lazy" decoding="async" width="640" height="440">`
      : `<div class="bike-art">${bikeArt(p.category, p.name, p.cc)}</div>`;
  }

  // Daftar produk dibuka bertahap supaya halaman tidak sangat panjang (terutama di HP)
  const pageSize = () => (window.matchMedia("(max-width: 640px)").matches ? 8 : 12);
  let shownCount = 0;

  function productCard(p, n) {
    return `
      <article class="product-card" style="animation-delay:${Math.min(n, 8) * 60}ms">
        <div class="product-media">
          ${p.badge ? `<span class="product-badge">${esc(p.badge)}</span>` : ""}
          <span class="product-cc">${esc(p.cc)} cc</span>
          ${productMedia(p, p._i)}
        </div>
        <div class="product-body">
          <span class="product-cat">${esc(CATEGORIES[p.category] || p.category)}</span>
          <h3 class="product-name">${esc(p.name)}</h3>
          <div class="product-price">
            <small>${esc(p.priceLabel || "Harga OTR Lampung")}</small>
            <strong>${rupiah(p.price)}</strong>
          </div>
          <div class="product-actions">
            <button class="btn btn-outline" data-detail="${p._i}" aria-label="Detail ${esc(p.name)}"><i class="fa-solid fa-circle-info"></i> Detail</button>
            <a class="btn btn-gold" href="${waLink(productMessage(p.name))}" target="_blank" rel="noopener" aria-label="Tanya ${esc(p.name)} via WhatsApp"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>
          </div>
        </div>
      </article>`;
  }

  function renderProducts(append = false) {
    const grid = $("#productGrid");
    const list = PRODUCTS.map((p, i) => ({ ...p, _i: i }))
      .filter((p) => activeCategory === "all" || p.category === activeCategory);
    const from = append ? shownCount : 0;
    shownCount = append ? shownCount + pageSize() : pageSize();
    const html = list.slice(from, shownCount).map((p, n) => productCard(p, n)).join("");
    if (append) grid.insertAdjacentHTML("beforeend", html); else grid.innerHTML = html;
    const more = $("#productMore");
    const shown = Math.min(shownCount, list.length), left = list.length - shown;
    more.hidden = left <= 0;
    if (left > 0) {
      $("#productCount").textContent = `Menampilkan ${shown} dari ${list.length} motor`;
      $("#productMoreBtn").textContent = `Tampilkan lebih banyak (${left} lagi)`;
    }
  }

  /* ---------- Modal helper ---------- */
  let lastFocus = null;
  function openModal(modal) {
    lastFocus = document.activeElement;
    modal.hidden = false;
    modal.classList.remove("closing");
    document.body.classList.add("modal-open");
    const focusTarget = $(".modal-close", modal);
    if (focusTarget) setTimeout(() => focusTarget.focus(), 50);
  }
  function closeModal(modal, after) {
    if (modal.hidden) return;
    modal.classList.add("closing");
    setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove("closing");
      if (!$$(".modal").some((m) => !m.hidden)) document.body.classList.remove("modal-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
      if (after) after();
    }, 280);
  }

  /* ---------- Pilihan warna di detail produk ---------- */
  // Data warna ada di assets/js/colors.js (kunci = nama atau seri produk).
  function colorsFor(p) {
    const map = (typeof PRODUCT_COLORS !== "undefined" && PRODUCT_COLORS) || {};
    return (p.colors && p.colors.length ? p.colors : map[p.name] || map[p.series]) || [];
  }

  function setupColors(p) {
    const list = colorsFor(p);
    const btn = $("#pmColorBtn"), panel = $("#pmColors"), box = $("#pmSwatches");
    const label = (c, i) => c.name || `Warna ${i + 1}`;
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    $("#pmColorEmpty").hidden = list.length > 0;
    $("#pmColorName").parentElement.hidden = !list.length;
    box.hidden = !list.length;
    box.innerHTML = list.map((c, i) => `
      <button type="button" class="pm-swatch${i === 0 ? " is-active" : ""}" role="radio" aria-checked="${i === 0}" data-ci="${i}" title="${esc(label(c, i))}" aria-label="${esc(label(c, i))}">
        ${c.hex ? `<span class="pm-dot" style="background:${esc(c.hex)}"></span>` : c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy" decoding="async">` : `<span class="pm-dot" style="background:#999"></span>`}
      </button>`).join("");
    if (list.length) $("#pmColorName").textContent = label(list[0], 0);
    btn.onclick = () => {
      panel.hidden = !panel.hidden;
      btn.setAttribute("aria-expanded", String(!panel.hidden));
    };
    box.onclick = (e) => {
      const sw = e.target.closest(".pm-swatch");
      if (!sw) return;
      const c = list[+sw.dataset.ci];
      $$(".pm-swatch", box).forEach((b) => { const on = b === sw; b.classList.toggle("is-active", on); b.setAttribute("aria-checked", String(on)); });
      $("#pmColorName").textContent = label(c, +sw.dataset.ci);
      if (c.image) {
        const alt = `Yamaha ${p.name} warna ${label(c, +sw.dataset.ci)}`;
        let img = $("#pmMedia img");
        if (!img) { $("#pmMedia").innerHTML = `<img alt="" width="640" height="440" decoding="async">`; img = $("#pmMedia img"); }
        img.src = c.image; img.alt = alt;
      }
    };
  }

  function initProductModal() {
    const modal = $("#productModal");
    $("#productGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-detail]");
      if (!btn) return;
      const p = PRODUCTS[+btn.dataset.detail];
      $("#pmMedia").innerHTML = productMedia(p, +btn.dataset.detail);
      setupColors(p);
      $("#pmPriceLabel").textContent = p.priceLabel || "Harga OTR Lampung";
      $("#pmCat").textContent = CATEGORIES[p.category] || p.category;
      $("#pmTitle").textContent = p.name;
      $("#pmDesc").textContent = p.desc || "";
      $("#pmCc").textContent = `${p.cc} cc`;
      $("#pmPrice").textContent = rupiah(p.price);
      $("#pmWa").href = waLink(productMessage(p.name));
      openModal(modal);
    });
    modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeModal(modal); });
  }

  /* ---------- Promo slider ---------- */
  function renderPromos() {
    $("#promoWrapper").innerHTML = PROMOS.map((p) => `
      <div class="swiper-slide">
        <div class="promo-slide ${p.image ? "has-img" : ""}">
          ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : ""}
          <div class="promo-deco" aria-hidden="true"></div>
          <i class="fa-solid ${esc(p.icon || "fa-tag")} promo-icon" aria-hidden="true"></i>
          <div class="promo-content">
            <span class="promo-label">${esc(p.label)}</span>
            <h3 class="promo-title">${esc(p.title)}</h3>
            <p class="promo-desc">${esc(p.desc)}</p>
            <a class="btn btn-gold" href="${waLink(p.message)}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ${esc(p.cta)}</a>
          </div>
        </div>
      </div>`).join("");

    if (typeof Swiper === "undefined") return;
    new Swiper(".promo-swiper", {
      effect: "fade",
      fadeEffect: { crossFade: true },
      speed: 900,
      loop: true,
      autoplay: { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true },
      pagination: { el: ".promo-pagination", clickable: true },
      navigation: { nextEl: ".promo-next", prevEl: ".promo-prev" },
      keyboard: { enabled: true },
      a11y: { prevSlideMessage: "Promo sebelumnya", nextSlideMessage: "Promo berikutnya" }
    });
  }

  /* ---------- Popup informasi (sekali per hari) ---------- */
  const store = {
    get(k, s = localStorage) { try { return s.getItem(k); } catch (e) { return null; } },
    set(k, v, s = localStorage) { try { s.setItem(k, v); } catch (e) { /* storage diblokir */ } }
  };
  const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD lokal

  function initPopup() {
    if (!POPUP.enabled) return;
    const key = "dyl_popup_" + POPUP.id;
    let session = null;
    try { session = sessionStorage; } catch (e) { session = null; }

    // Disembunyikan sampai besok bila dicentang, atau sudah ditutup di sesi ini
    if (store.get(key) === today()) return;
    if (session && store.get(key, session) === "closed") return;

    const modal = $("#infoPopup");
    $("#popupLabel").textContent = POPUP.label;
    $("#popupTitle").textContent = POPUP.title;
    $("#popupDesc").textContent = POPUP.desc;
    $("#popupCta span").textContent = POPUP.ctaText;
    $("#popupCta").href = waLink(POPUP.ctaMessage);
    if (POPUP.image) {
      const img = $("#popupImg");
      img.src = POPUP.image; img.alt = POPUP.title; img.hidden = false;
      $("#popupBanner").classList.add("has-img");
    } else {
      $("#popupArt").innerHTML = bikeArt("maxi", "", "");
    }

    const close = () => {
      if ($("#popupDontShow").checked) store.set(key, today());
      if (session) store.set(key, "closed", session);
      closeModal(modal);
    };
    modal.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    $("#popupCta").addEventListener("click", close);
    modal._close = close;

    setTimeout(() => openModal(modal), POPUP.delayMs || 1000);
  }

  /* ---------- Navbar, menu, scroll ---------- */
  function initNav() {
    const nav = $("#navbar");
    const toggle = $("#menuToggle");
    const menu = $("#mobileMenu");
    const backTop = $("#backToTop");

    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle("scrolled", y > 30);
      backTop.classList.toggle("show", y > 600);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", open);
      menu.hidden = !open;
      if (open) nav.classList.add("scrolled"); else onScroll();
    });
    $$("a", menu).forEach((a) => a.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      menu.hidden = true;
    }));

    backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

    // Tandai menu aktif sesuai section yang terlihat
    const links = $$(".nav-links .nav-link");
    const sections = links.map((l) => $(l.getAttribute("href"))).filter(Boolean);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + en.target.id));
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      sections.forEach((s) => io.observe(s));
    }

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const popup = $("#infoPopup");
      if (!popup.hidden) return popup._close ? popup._close() : closeModal(popup);
      const pm = $("#productModal");
      if (!pm.hidden) closeModal(pm);
    });
  }

  /* ---------- Preloader ---------- */
  function hidePreloader() {
    const pre = $("#preloader");
    if (!pre || pre.classList.contains("done")) return;
    pre.classList.add("done");
    setTimeout(() => pre.remove(), 700);
  }

  /* ---------- Init ---------- */
  /* ---------- Blok penawaran (checklist) & galeri foto ---------- */
  function renderOffer() {
    const o = SITE.offer, sec = $("#penawaran");
    if (!sec) return;
    if (!o || o.enabled === false || !(o.items || []).length) { sec.hidden = true; return; }
    const h = o.headline || [];
    $("#offerEyebrow").textContent = o.eyebrow || "";
    $("#offerL1").textContent = h[0] || "";
    $("#offerL2").textContent = h[1] || "";
    $("#offerL3").textContent = h[2] || "";
    $("#offerCtaText").textContent = o.ctaText || "Hubungi Sales";
    $("#offerCta").dataset.waMsg = o.ctaMessage || "";
    const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    $("#offerList").innerHTML = o.items.map((t) => `<li><span class="tick">${tick}</span><span>${esc(t)}</span></li>`).join("");
    sec.hidden = false;
  }
  function renderGallery() {
    const sec = $("#galeri"), grid = $("#galleryGrid");
    const items = (SITE.gallery || []).filter((g) => g && g.image);
    if (!sec || !items.length) { if (sec) sec.hidden = true; return; }
    grid.className = "gallery gallery-" + (items.length === 3 ? "3" : "n");
    grid.innerHTML = items.map((g, i) => `
      <figure class="gal" data-aos="fade-up" data-aos-delay="${i * 120 > 240 ? 240 : (i === 1 ? 120 : i === 2 ? 240 : 0)}">
        <img src="${esc(g.image)}" alt="${esc(g.title || "Foto dealer")}" loading="lazy" decoding="async" onerror="this.closest('figure').hidden=true">
        ${(g.title || g.caption) ? `<figcaption>${g.title ? `<strong>${esc(g.title)}</strong>` : ""}${g.caption ? `<span>${esc(g.caption)}</span>` : ""}</figcaption>` : ""}
      </figure>`).join("");
    sec.hidden = false;
  }

  /* ---------- Gelembung chat WhatsApp (di samping tombol WA) ---------- */
  function initWaBubble() {
    const cfg = SITE.waBubble, box = $("#waBubble");
    if (!box || !cfg || !cfg.enabled || !cfg.title) return;
    try { if (sessionStorage.getItem("waBubbleOff") === "1") return; } catch (e) { /* abaikan */ }
    $("#waBubbleTitle").textContent = cfg.title;
    $("#waBubbleText").textContent = cfg.text || "";
    setTimeout(() => { box.hidden = false; requestAnimationFrame(() => box.classList.add("show")); }, 2500);
    $("#waBubbleClose").addEventListener("click", () => {
      box.classList.remove("show");
      setTimeout(() => { box.hidden = true; }, 350);
      try { sessionStorage.setItem("waBubbleOff", "1"); } catch (e) { /* abaikan */ }
    });
  }

  function init() {
    renderSiteInfo();
    renderFilters();
    renderProducts();
    $("#productMoreBtn").addEventListener("click", () => renderProducts(true));
    initProductModal();
    renderPromos();
    renderOffer();
    renderGallery();
    initNav();
    bindWhatsAppLinks();
    initPopup();
    initWaBubble();
    initReveal();
  }

  /* ---------- Scroll animation (AOS + pengaman IntersectionObserver) ---------- */
  function initReveal() {
    const els = $$("[data-aos]");
    const show = (el) => el.classList.add("aos-animate");
    if (typeof AOS !== "undefined") {
      AOS.init({ once: true, duration: 900, offset: 60, easing: "ease-out-cubic" });
    }
    if (!("IntersectionObserver" in window)) { els.forEach(show); return; }
    document.documentElement.classList.add("reveal-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach((el) => io.observe(el));
    // pengaman: pastikan tidak ada konten yang tertahan tersembunyi
    setTimeout(() => els.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) show(el); }), 1500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.addEventListener("load", hidePreloader);
  setTimeout(hidePreloader, 2500); // pengaman bila ada aset lambat
})();
