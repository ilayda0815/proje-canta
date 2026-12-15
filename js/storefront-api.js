/**
 * Nova Pak — Cloudflare D1 Public API Ön Yüz İstemcisi
 *
 * Tüm müşteri sayfaları için tek dinamik veri katmanı:
 *   - GET /api/settings   -> Hero, iletişim, telefon, WhatsApp, e-posta, adres, Instagram, Hakkımızda
 *   - GET /api/categories -> Yalnızca aktif VE içinde en az 1 aktif ürün bulunan kategoriler
 *   - GET /api/sectors    -> Yalnızca aktif sektörler
 *   - GET /api/products   -> Aktif ürünler, kategori/sektör filtresi, final_price & effective_discount_rate
 *   - GET /api/references -> Aktif kurumsal referanslar (sağda şeffaf filigran logo tasarımıyla)
 */

(function () {
  'use strict';

  const priceFmt = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const intFmt = new Intl.NumberFormat('tr-TR');

  const cache = {
    settings: null,
    categories: null,
    sectors: null,
    references: null,
    corporate: null,
  };

  const state = {
    whatsapp: '905305684416',
    phone: '+90 530 568 44 16',
    settings: {},
    categories: [],
    sectors: [],
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveAssetUrl(rawPath) {
    const val = String(rawPath || '').trim();
    if (!val) return '';
    if (/^(https?:)?\/\//i.test(val) || val.startsWith('data:')) return val;
    if (val.startsWith('/media/') || val.startsWith('/assets/')) return val;
    if (val.startsWith('./')) return '/' + val.slice(2);
    if (val.startsWith('/')) return val;
    return '/' + val;
  }

  function cleanDigits(str) {
    return String(str || '').replace(/\D+/g, '');
  }

  function formatWaDigits(raw) {
    let digits = cleanDigits(raw);
    if (!digits) return '';
    if (digits.startsWith('0') && digits.length === 11) digits = '9' + digits;
    else if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
    return digits;
  }

  function formatPhoneDisplay(raw) {
    const text = String(raw || '').trim();
    if (!text) return '';
    if (/[+\s-]/.test(text)) return text;
    const digits = formatWaDigits(text);
    if (digits.length === 12 && digits.startsWith('90')) {
      return `+90 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
    }
    return text;
  }

  function normalizeInstagram(raw) {
    const val = String(raw || '').trim();
    if (!val) return null;
    let handle = val;
    if (/instagram\.com/i.test(val)) {
      const m = val.match(/instagram\.com\/([^/?#]+)/i);
      handle = m ? m[1] : val;
    }
    handle = handle.replace(/^@+/, '').replace(/\/+$/, '');
    if (!handle) return null;
    return {
      handle: '@' + handle,
      username: handle,
      url: 'https://www.instagram.com/' + encodeURIComponent(handle),
    };
  }

  function formatTwoToneHeading(text, spanClass) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const brandMatch = clean.match(/^(Nova Pak)\s+(.+)$/i);
    if (brandMatch) {
      const clsAttr = spanClass ? ` class="${spanClass}"` : '';
      return `<span${clsAttr}>${esc(brandMatch[1])}</span> ${esc(brandMatch[2])}`;
    }
    const words = clean.split(/\s+/);
    if (words.length >= 3) {
      const clsAttr = spanClass ? ` class="${spanClass}"` : '';
      if (spanClass) {
        return `<span${clsAttr}>${esc(words.slice(0, 2).join(' '))}</span> ${esc(words.slice(2).join(' '))}`;
      }
      return `${esc(words.slice(0, -2).join(' '))} <span>${esc(words.slice(-2).join(' '))}</span>`;
    }
    return esc(clean);
  }

  function formatAddressHtml(rawAdres) {
    const lines = String(rawAdres || '')
      .split(/\r?\n|\s*\|\s*/)
      .map((l) => l.trim())
      .filter(Boolean);

    return lines
      .map((line, idx) => {
        const match = line.match(/^([^:]{2,20}:)\s*(.+)$/);
        const mt = idx > 0 ? ' display: inline-block; margin-top: 4px;' : '';
        if (match) {
          return `<strong style="color: var(--color-white);${mt}">${esc(match[1])}</strong> ${esc(match[2])}`;
        }
        return `<span${mt ? ` style="${mt}"` : ''}>${esc(line)}</span>`;
      })
      .join('<br>');
  }

  async function apiGet(path) {
    const res = await fetch(path, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function fetchSettings() {
    if (!cache.settings) {
      cache.settings = apiGet('/api/settings')
        .then((d) => d.settings || {})
        .catch(() => ({}));
    }
    return cache.settings;
  }

  function fetchCategories() {
    if (!cache.categories) {
      cache.categories = apiGet('/api/categories')
        .then((d) => d.categories || [])
        .catch(() => []);
    }
    return cache.categories;
  }

  function fetchSectors() {
    if (!cache.sectors) {
      cache.sectors = apiGet('/api/sectors')
        .then((d) => d.sectors || [])
        .catch(() => []);
    }
    return cache.sectors;
  }

  function fetchReferences() {
    if (!cache.references) {
      cache.references = apiGet('/api/references')
        .then((d) => d.references || [])
        .catch(() => []);
    }
    return cache.references;
  }

  function fetchCorporate() {
    if (!cache.corporate) {
      cache.corporate = apiGet('/api/corporate')
        .then((d) => ({
          pages_list: Array.isArray(d.pages_list) ? d.pages_list : [],
          pages: d.pages || {},
          team_members: d.team_members || [],
          group_companies: d.group_companies || [],
          awards_sponsorships: d.awards_sponsorships || [],
          faqs: d.faqs || [],
        }))
        .catch(() => null);
    }
    return cache.corporate;
  }

  async function fetchCorporatePage(slug) {
    if (!slug) return null;
    try {
      const data = await apiGet(`/api/corporate/${encodeURIComponent(slug)}`);
      return data.page || null;
    } catch {
      return null;
    }
  }

  async function fetchProducts(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'all') {
        qs.set(k, String(v));
      }
    });
    const url = `/api/products${qs.toString() ? '?' + qs.toString() : ''}`;
    try {
      const data = await apiGet(url);
      return {
        total: Number(data.total ?? 0),
        products: Array.isArray(data.products) ? data.products : [],
      };
    } catch {
      return { total: 0, products: [] };
    }
  }

  // ---------------------------------------------------------------------------
  // Fiyat, İskonto ve Stok HTML Üreticileri (Ödeme/Sepet Yok — Teklif Akışı)
  // ---------------------------------------------------------------------------
  function formatPriceNumber(val) {
    return `${priceFmt.format(Number(val || 0))} TL`;
  }

  function buildPriceHtml(product, { showKdv = false } = {}) {
    const base = Number(product.base_price ?? 0);
    const finalPrice = Number(product.final_price ?? base);
    const disc = Number(product.effective_discount_rate ?? 0);

    if (!Number.isFinite(base) || base <= 0) {
      return `
        <div class="np-price-block">
          <span class="np-price-quote">Teklif Alınız</span>
        </div>
      `;
    }

    const kdvLine = showKdv
      ? `<span class="product-order-label">+ KDV</span>`
      : '';

    if (disc > 0) {
      const discLabel = `-%${Number.isInteger(disc) ? disc : disc.toFixed(1).replace('.', ',')}`;
      return `
        <div class="np-price-block">
          <div class="np-price-row">
            <span class="np-price-old">${esc(formatPriceNumber(base))}</span>
            <span class="np-discount-badge">${esc(discLabel)}</span>
          </div>
          <span class="np-price-final">${esc(formatPriceNumber(finalPrice))}</span>
          ${kdvLine}
        </div>
      `;
    }

    return `
      <div class="np-price-block">
        <span class="np-price-final">${esc(formatPriceNumber(finalPrice))}</span>
        ${kdvLine}
      </div>
    `;
  }

  function buildStockBadgeHtml(product, { showQty = false } = {}) {
    const stock = Number(product.stock ?? 0);
    if (stock > 0) {
      const label = showQty && product.source === 'xml'
        ? `Stokta • ${intFmt.format(stock)} Adet`
        : 'Stokta';
      return `<span class="np-stock-badge np-stock-badge--in">${esc(label)}</span>`;
    }
    return `<span class="np-stock-badge np-stock-badge--out">Stok Sorunuz</span>`;
  }

  function buildWhatsAppQuoteUrl(product) {
    const base = Number(product.base_price ?? 0);
    const finalPrice = Number(product.final_price ?? base);
    const pricePart = base > 0 ? `, Fiyat: ${formatPriceNumber(finalPrice)}` : '';
    const catPart = product.category_name ? `${product.category_name}, ` : '';
    const msg = `Merhaba Nova Pak, "${product.name}" (${catPart}Kod: ${product.sku}${pricePart}) hakkında bilgi ve fiyat teklifi almak istiyorum.`;
    return `https://wa.me/${state.whatsapp}?text=${encodeURIComponent(msg)}`;
  }

  // ---------------------------------------------------------------------------
  // Ürün Detay Modalı (Teklif / WhatsApp Akışı)
  // ---------------------------------------------------------------------------
  let modalEl = null;

  function ensureDetailModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 'np-modal-overlay';
    modalEl.id = 'npProductModal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.innerHTML = `
      <div class="np-modal">
        <button type="button" class="np-modal__close" aria-label="Kapat">&times;</button>
        <div class="np-modal__body"></div>
      </div>
    `;
    document.body.appendChild(modalEl);

    const close = () => {
      modalEl.classList.remove('is-open');
      modalEl.querySelectorAll('.np-modal__zoom-lens.is-active, .np-modal__zoom-pane.is-active, .np-modal__main-img-wrap.is-zooming').forEach((el) => {
        el.classList.remove('is-active', 'is-zooming');
      });
      document.body.style.overflow = '';
    };
    modalEl.querySelector('.np-modal__close').addEventListener('click', close);
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl.classList.contains('is-open')) close();
    });

    return modalEl;
  }

  function openProductDetailModal(product) {
    if (!product) return;
    const overlay = ensureDetailModal();
    const body = overlay.querySelector('.np-modal__body');

    const fallbackImg = '/assets/images/brand/nova-pak-logo-clean.png';
    const gallery = Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery.map(resolveAssetUrl).filter(Boolean)
      : [resolveAssetUrl(product.image_url) || fallbackImg];
    const mainImg = gallery[0] || fallbackImg;

    const sectorTags = (product.sectors || [])
      .map((s) => `<span class="product-sector-tag">${esc(s.name)}</span>`)
      .join('');

    const thumbsHtml = gallery.length > 1
      ? `<div class="np-modal__thumbs">
          ${gallery
            .slice(0, 6)
            .map(
              (url, idx) => `
                <button type="button" class="np-modal__thumb ${idx === 0 ? 'is-active' : ''}" data-img="${esc(url)}">
                  <img src="${esc(url)}" alt="${esc(product.name)}" loading="lazy" />
                </button>
              `
            )
            .join('')}
        </div>`
      : '';

    const waUrl = buildWhatsAppQuoteUrl(product);

    body.innerHTML = `
      <div class="np-modal__grid">
        <div class="np-modal__media">
          <div class="np-modal__main-img-wrap">
            <img src="${esc(mainImg)}" alt="${esc(product.name)}" class="np-modal__main-img" onerror="this.onerror=null;this.src='${fallbackImg}';" />
            <div class="np-modal__zoom-lens" aria-hidden="true"></div>
            <span class="np-modal__zoom-hint" aria-hidden="true">Yakınlaştır (2.5x)</span>
          </div>
          ${thumbsHtml}
        </div>
        <div class="np-modal__info">
          <div class="np-modal__meta">
            <span class="np-modal__sku">${esc(product.sku)}</span>
            ${product.category_name ? `<span class="product-cat-tag">${esc(product.category_name)}</span>` : ''}
            ${sectorTags}
          </div>
          <h2 class="np-modal__title">${esc(product.name)}</h2>
          ${product.specs ? `<div class="np-modal__specs">${esc(product.specs)}</div>` : ''}
          <p class="np-modal__desc">${esc(product.description || 'Kurumsal logo baskılı özel üretim ürünü.')}</p>
          <div class="np-modal__pricing">
            ${buildPriceHtml(product, { showKdv: product.source === 'xml' })}
            ${buildStockBadgeHtml(product, { showQty: true })}
          </div>
          <div class="np-modal__actions">
            <a href="${esc(waUrl)}" target="_blank" rel="noopener" class="btn btn--primary" style="flex:1;justify-content:center;">
              <span>WhatsApp ile Teklif Al</span>
            </a>
          </div>
          <div class="np-modal__zoom-pane" aria-hidden="true">
            <span class="np-modal__zoom-badge">2.5x Detay</span>
          </div>
        </div>
      </div>
    `;

    const mainImgWrap = body.querySelector('.np-modal__main-img-wrap');
    const mainImgEl = body.querySelector('.np-modal__main-img');
    const zoomLens = body.querySelector('.np-modal__zoom-lens');
    const zoomPane = body.querySelector('.np-modal__zoom-pane');

    // Masaüstü yan yana 2.5x yakınlaştırma penceresi (mobilde devre dışı)
    if (mainImgWrap && mainImgEl && zoomLens && zoomPane) {
      const ZOOM_FACTOR = 2.5;
      const hoverMq = window.matchMedia('(hover: hover) and (min-width: 768px)');

      const syncZoomImage = () => {
        const src = mainImgEl.currentSrc || mainImgEl.getAttribute('src') || mainImg;
        zoomPane.style.backgroundImage = `url("${src.replace(/"/g, '\\"')}")`;
      };

      const hideZoom = () => {
        mainImgWrap.classList.remove('is-zooming');
        zoomLens.classList.remove('is-active');
        zoomPane.classList.remove('is-active');
      };

      const updateZoom = (clientX, clientY) => {
        if (!hoverMq.matches) {
          hideZoom();
          return;
        }
        const rect = mainImgWrap.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        syncZoomImage();

        // Sağ önizleme penceresi sol fotoğraf kutusuyla birebir aynı yükseklikte hizalanır
        const paneHeight = Math.round(rect.height);
        zoomPane.style.height = `${paneHeight}px`;
        const paneWidth = zoomPane.offsetWidth || rect.width;

        const lensW = Math.min(rect.width * 0.72, paneWidth / ZOOM_FACTOR);
        const lensH = Math.min(rect.height * 0.72, paneHeight / ZOOM_FACTOR);

        const cx = Math.max(lensW / 2, Math.min(rect.width - lensW / 2, clientX - rect.left));
        const cy = Math.max(lensH / 2, Math.min(rect.height - lensH / 2, clientY - rect.top));
        const lensLeft = cx - lensW / 2;
        const lensTop = cy - lensH / 2;

        zoomLens.style.width = `${lensW.toFixed(1)}px`;
        zoomLens.style.height = `${lensH.toFixed(1)}px`;
        zoomLens.style.transform = `translate3d(${lensLeft.toFixed(1)}px, ${lensTop.toFixed(1)}px, 0)`;

        const natW = mainImgEl.naturalWidth;
        const natH = mainImgEl.naturalHeight;
        if (natW > 0 && natH > 0) {
          const coverScale = Math.max(rect.width / natW, rect.height / natH);
          const dispW = natW * coverScale;
          const dispH = natH * coverScale;
          const offX = (rect.width - dispW) / 2;
          const offY = (rect.height - dispH) / 2;

          const bgW = dispW * ZOOM_FACTOR;
          const bgH = dispH * ZOOM_FACTOR;
          const bgPosX = -(lensLeft - offX) * ZOOM_FACTOR;
          const bgPosY = -(lensTop - offY) * ZOOM_FACTOR;

          zoomPane.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
          zoomPane.style.backgroundPosition = `${bgPosX.toFixed(1)}px ${bgPosY.toFixed(1)}px`;
        } else {
          const px = ((clientX - rect.left) / rect.width) * 100;
          const py = ((clientY - rect.top) / rect.height) * 100;
          zoomPane.style.backgroundSize = `${ZOOM_FACTOR * 100}%`;
          zoomPane.style.backgroundPosition = `${px.toFixed(2)}% ${py.toFixed(2)}%`;
        }

        mainImgWrap.classList.add('is-zooming');
        zoomLens.classList.add('is-active');
        zoomPane.classList.add('is-active');
      };

      mainImgWrap.addEventListener('mouseenter', (e) => {
        if (!hoverMq.matches) return;
        updateZoom(e.clientX, e.clientY);
      });
      mainImgWrap.addEventListener('mousemove', (e) => {
        if (!hoverMq.matches) return;
        updateZoom(e.clientX, e.clientY);
      });
      mainImgWrap.addEventListener('mouseleave', hideZoom);
      mainImgEl.addEventListener('load', syncZoomImage);
      syncZoomImage();

      body.querySelectorAll('.np-modal__thumb').forEach((btn) => {
        btn.addEventListener('click', () => {
          body.querySelectorAll('.np-modal__thumb').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          if (mainImgEl) mainImgEl.src = btn.getAttribute('data-img') || mainImg;
          syncZoomImage();
        });
      });
    } else {
      body.querySelectorAll('.np-modal__thumb').forEach((btn) => {
        btn.addEventListener('click', () => {
          body.querySelectorAll('.np-modal__thumb').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          if (mainImgEl) mainImgEl.src = btn.getAttribute('data-img') || mainImg;
        });
      });
    }

    overlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  // ---------------------------------------------------------------------------
  // 1. SİTE AYARLARI & HAKKIMIZDA HİDRASYONU (/api/settings)
  // ---------------------------------------------------------------------------
  function applySettings(settings) {
    if (!settings || typeof settings !== 'object') return;
    state.settings = settings;

    const telefon = String(settings.telefon || '').trim();
    const telefonDigits = formatWaDigits(telefon);
    const waDigits = formatWaDigits(settings.whatsapp || telefon);
    const waDisplay = formatPhoneDisplay(settings.whatsapp || telefon);
    const email = String(settings.email || '').trim();
    const adres = String(settings.adres || '').trim();
    const ig = normalizeInstagram(settings.instagram);

    if (waDigits) state.whatsapp = waDigits;
    if (telefon) state.phone = telefon;

    // Hero başlık ve açıklama (index.html)
    if (settings.hero_baslik) {
      const heroTitleEl = document.querySelector('[data-cms="hero_baslik"]');
      if (heroTitleEl) {
        heroTitleEl.innerHTML = formatTwoToneHeading(settings.hero_baslik, 'hero-title__brand');
      }
      const heroTagTitleEl = document.querySelector('[data-cms="hero_tag_baslik"]');
      if (heroTagTitleEl) {
        heroTagTitleEl.textContent = String(settings.hero_baslik).trim();
      }
    }

    if (settings.hero_aciklama) {
      const heroDescEl = document.querySelector('[data-cms="hero_aciklama"]');
      if (heroDescEl) heroDescEl.textContent = String(settings.hero_aciklama).trim();
    }

    if (settings.hero_eyebrow) {
      const el = document.querySelector('[data-cms="hero_eyebrow"]');
      if (el) el.textContent = String(settings.hero_eyebrow).trim();
    }
    if (settings.hero_cta_primary) {
      const el = document.querySelector('[data-cms="hero_cta_primary"]');
      if (el) el.textContent = String(settings.hero_cta_primary).trim();
    }
    if (settings.hero_cta_secondary) {
      const el = document.querySelector('[data-cms="hero_cta_secondary"]');
      if (el) el.textContent = String(settings.hero_cta_secondary).trim();
    }

    // Plastik Poşet vs. Nova Pak Karşılaştırma Bölümü (index.html)
    const setTextCms = (key, val) => {
      if (!val) return;
      document.querySelectorAll(`[data-cms="${key}"]`).forEach((el) => {
        el.textContent = String(val).trim();
      });
    };
    const setSplitColonHeading = (key, val) => {
      if (!val) return;
      const clean = String(val).trim();
      const idx = clean.indexOf(':');
      const html =
        idx > 0 && idx < clean.length - 1
          ? `${esc(clean.slice(0, idx + 1))} <span class="serif-accent">${esc(clean.slice(idx + 1).trim())}</span>`
          : formatTwoToneHeading(clean, '');
      document.querySelectorAll(`[data-cms="${key}"]`).forEach((el) => {
        el.innerHTML = html;
      });
    };

    setTextCms('sustain_tag', settings.sustain_tag);
    setSplitColonHeading('sustain_title', settings.sustain_title);
    setTextCms('sustain_plastic_badge', settings.sustain_plastic_badge);
    setTextCms('sustain_plastic_title', settings.sustain_plastic_title);
    setTextCms('sustain_eco_badge', settings.sustain_eco_badge);
    setTextCms('sustain_eco_title', settings.sustain_eco_title);

    const renderCompareList = (key, rawJson, iconChar, iconMod) => {
      const ul = document.querySelector(`[data-cms="${key}"]`);
      if (!ul || !rawJson) return;
      try {
        const arr = JSON.parse(rawJson);
        if (Array.isArray(arr) && arr.length > 0) {
          ul.innerHTML = arr
            .map(
              (item) => `
                <li class="sustainability-item">
                  <span class="sustainability-item__icon sustainability-item__icon--${iconMod}">${iconChar}</span>
                  <div>${item.title ? `<strong>${esc(item.title)}</strong> ` : ''}${esc(item.desc || '')}</div>
                </li>
              `
            )
            .join('');
        }
      } catch {
        // geçersiz JSON
      }
    };
    renderCompareList('sustain_plastic_items', settings.sustain_plastic_items, '✕', 'bad');
    renderCompareList('sustain_eco_items', settings.sustain_eco_items, '✓', 'good');

    // Üretim Standartlarımız (01-04)
    setTextCms('process_tag', settings.process_tag);
    setSplitColonHeading('process_title', settings.process_title);
    const procGrid = document.querySelector('[data-cms="process_steps"]');
    if (procGrid && settings.process_steps) {
      try {
        const steps = JSON.parse(settings.process_steps);
        if (Array.isArray(steps) && steps.length > 0) {
          procGrid.innerHTML = steps
            .map(
              (st, idx) => `
                <div class="process-card">
                  <div class="process-card__step">${esc(st.step || String(idx + 1).padStart(2, '0'))}</div>
                  <h3 class="process-card__title">${esc(st.title || '')}</h3>
                  <p class="process-card__desc">${esc(st.desc || '')}</p>
                </div>
              `
            )
            .join('');
        }
      } catch {
        // geçersiz JSON
      }
    }

    // Lacivert İmalatçı CTA Bandı
    setTextCms('cta_tag', settings.cta_tag);
    setTextCms('cta_title', settings.cta_title);
    setTextCms('cta_desc', settings.cta_desc);
    setTextCms('cta_secondary_btn', settings.cta_secondary_btn);

    // Çalışma Saatleri
    setTextCms('calisma_saatleri', settings.calisma_saatleri);

    // Footer Marka Açıklaması, Slogan & Telif Hakkı
    if (settings.footer_aciklama) {
      document.querySelectorAll('.footer-brand__desc').forEach((el) => {
        el.textContent = String(settings.footer_aciklama).trim();
      });
    }
    if (settings.slogan) {
      const cleanSlogan = String(settings.slogan).trim();
      document.querySelectorAll('.footer-bottom__motto').forEach((el) => {
        el.textContent = cleanSlogan.startsWith('"') ? cleanSlogan : `"${cleanSlogan}"`;
      });
    }
    if (settings.footer_copyright) {
      document.querySelectorAll('.footer-bottom p:first-child').forEach((el) => {
        el.textContent = String(settings.footer_copyright).trim();
      });
    }

    // Ana Sayfa SEO Başlığı & Meta Açıklaması
    const isHomePage = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html');
    if (isHomePage) {
      if (settings.seo_title) document.title = String(settings.seo_title).trim();
      if (settings.seo_description) {
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.setAttribute('content', String(settings.seo_description).trim());
      }
    }

    // Üst Duyuru Bandı (duyuru_aktif === '1' ve metin doluysa)
    const existingBar = document.getElementById('npAnnouncementBar');
    const annActive = settings.duyuru_aktif === '1' || settings.duyuru_aktif === 'true';
    const annText = String(settings.duyuru_metni || '').trim();
    const annLink = String(settings.duyuru_link || '').trim();
    if (annActive && annText) {
      const bar = existingBar || document.createElement('div');
      bar.id = 'npAnnouncementBar';
      bar.className = 'np-announcement-bar';
      bar.innerHTML = annLink
        ? `<a href="${esc(annLink)}">${esc(annText)}</a>`
        : `<span>${esc(annText)}</span>`;
      if (!existingBar) document.body.prepend(bar);
      document.body.classList.add('has-announcement');
    } else {
      if (existingBar) existingBar.remove();
      document.body.classList.remove('has-announcement');
    }

    // Tüm telefon linkleri
    if (telefon && telefonDigits) {
      document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
        a.setAttribute('href', `tel:+${telefonDigits}`);
        const innerSpan = a.querySelector('span');
        if (innerSpan) innerSpan.textContent = telefon;
        else a.textContent = telefon;
      });
    }

    // Tüm WhatsApp linkleri
    const waTemplate = String(settings.whatsapp_template || '').trim();
    if (waDigits) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
        const prevHref = a.getAttribute('href') || '';
        const qIndex = prevHref.indexOf('?');
        let queryPart = qIndex >= 0 ? prevHref.slice(qIndex) : '';
        if (waTemplate && (a.classList.contains('whatsapp-float-btn') || a.querySelector('[data-cms="whatsapp_cta"]'))) {
          queryPart = `?text=${encodeURIComponent(waTemplate)}`;
        }
        a.setAttribute('href', `https://wa.me/${waDigits}${queryPart}`);
      });

      document.querySelectorAll('[data-cms="whatsapp_cta"]').forEach((el) => {
        el.textContent = `WhatsApp: ${waDisplay || telefon}`;
      });
      document.querySelectorAll('[data-cms="whatsapp_number"]').forEach((el) => {
        el.textContent = waDisplay || telefon;
      });
    }

    // E-posta
    if (email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
        a.setAttribute('href', `mailto:${email}`);
        a.textContent = email;
      });
    }

    // Instagram
    if (ig) {
      document.querySelectorAll('a[href*="instagram.com"]').forEach((a) => {
        a.setAttribute('href', ig.url);
        a.textContent = ig.handle;
      });
    }

    // Adresler (Footer & İletişim)
    if (adres) {
      const footerAdresEls = document.querySelectorAll('[data-cms="adres"]');
      if (footerAdresEls.length > 0) {
        footerAdresEls.forEach((el) => {
          el.innerHTML = formatAddressHtml(adres);
        });
      } else {
        document.querySelectorAll('.footer-col--contact .footer-contact-item span').forEach((span) => {
          if (span.textContent && (span.textContent.includes('Ofis:') || span.textContent.includes('ANKARA'))) {
            span.innerHTML = formatAddressHtml(adres);
          }
        });
      }

      const lines = adres.split(/\r?\n|\s*\|\s*/).map((l) => l.trim()).filter(Boolean);
      const officeLine = lines.find((l) => /^ofis\s*:/i.test(l)) || lines[0] || '';
      const factoryLine = lines.find((l) => /^fabrika\s*:/i.test(l)) || (lines.length > 1 ? lines[1] : '');

      const officeEl = document.querySelector('[data-cms="adres_ofis"]');
      if (officeEl && officeLine) {
        const cleanOffice = officeLine.replace(/^ofis\s*:\s*/i, '');
        officeEl.innerHTML = `<strong style="color: var(--color-primary-navy);">${esc(settings.firma_adi || 'NOVA PAK ÇANTA & PROMOSYON')}</strong><br />${esc(cleanOffice)}`;
      }
      const factoryEl = document.querySelector('[data-cms="adres_fabrika"]');
      if (factoryEl && factoryLine) {
        factoryEl.textContent = factoryLine.replace(/^fabrika\s*:\s*/i, '');
      }
    }

    // Hakkımızda (firma-profili.html & kurumsal.html)
    const aboutRoot = document.querySelector('[data-cms-about-root]');
    if (aboutRoot) {
      const altBaslikEl = aboutRoot.querySelector('[data-cms-about="alt_baslik"]');
      if (altBaslikEl && settings.hakkimizda_alt_baslik) {
        altBaslikEl.textContent = settings.hakkimizda_alt_baslik.trim();
      }

      const baslikEl = aboutRoot.querySelector('[data-cms-about="baslik"]');
      if (baslikEl && settings.hakkimizda_baslik) {
        baslikEl.innerHTML = formatTwoToneHeading(settings.hakkimizda_baslik, '');
      }

      const icerikEl = aboutRoot.querySelector('[data-cms-about="icerik"]');
      if (icerikEl && settings.hakkimizda_icerik) {
        const paragraphs = settings.hakkimizda_icerik
          .split(/\r?\n\s*\r?\n/)
          .map((p) => p.trim())
          .filter(Boolean);
        if (paragraphs.length > 0) {
          icerikEl.innerHTML = paragraphs
            .map((p, idx) => `<p class="${idx === 0 ? 'corp-block__lead' : 'corp-block__text'}">${esc(p).replace(/\r?\n/g, '<br />')}</p>`)
            .join('');
        }
      }

      const gorselWrap = aboutRoot.querySelector('[data-cms-about="gorsel_wrap"]');
      const gorselImg = aboutRoot.querySelector('[data-cms-about="gorsel"]');
      if (gorselWrap && gorselImg) {
        const imgUrl = resolveAssetUrl(settings.hakkimizda_gorsel);
        if (imgUrl) {
          gorselImg.setAttribute('src', imgUrl);
          gorselImg.setAttribute('alt', String(settings.hakkimizda_baslik || 'Nova Pak Kurumsal').trim());
          gorselWrap.style.display = 'block';
        } else {
          gorselWrap.style.display = 'none';
        }
      }

      const statsEl = aboutRoot.querySelector('[data-cms-about="istatistikler"]');
      if (statsEl && settings.hakkimizda_istatistikler) {
        try {
          const stats = JSON.parse(settings.hakkimizda_istatistikler);
          if (Array.isArray(stats) && stats.length > 0) {
            statsEl.innerHTML = stats
              .map(
                (stat) => `
                  <div class="corp-stat-item">
                    <span class="corp-stat-item__val">${esc(stat.deger || '')}</span>
                    <span class="corp-stat-item__lbl">${esc(stat.etiket || '')}</span>
                  </div>
                `
              )
              .join('');
          }
        } catch {
          // geçersiz JSON istatistik -> mevcut HTML kalsın
        }
      }
    }

    // İstatistik Kartları (500+, 250K+, Tamamen Özel, %99.4)
    document.querySelectorAll('[data-stat-card]').forEach((card) => {
      const idx = card.getAttribute('data-stat-card');
      if (!idx) return;
      const mainVal = settings[`stat_${idx}_main`];
      const accentVal = settings[`stat_${idx}_accent`];
      const labelVal = settings[`stat_${idx}_label`];

      const numEl = card.querySelector('[data-stat-num]');
      if (numEl && (mainVal !== undefined || accentVal !== undefined)) {
        const m = String(mainVal ?? '').trim();
        const a = String(accentVal ?? '').trim();
        if (m || a) {
          const needsSpace = m && a && /^[\p{L}\p{N}]/u.test(a);
          numEl.innerHTML = `${esc(m)}${a ? `<span>${needsSpace ? ' ' : ''}${esc(a)}</span>` : ''}`;
        }
      }

      const labelEl = card.querySelector('[data-stat-label]');
      if (labelEl && labelVal !== undefined && String(labelVal).trim()) {
        labelEl.textContent = String(labelVal).trim();
      }
    });

    window.dispatchEvent(new CustomEvent('novapak:settings-loaded', { detail: settings }));
  }

  // ---------------------------------------------------------------------------
  // 2. DİNAMİK KATEGORİ & SEKTÖR MENÜLERİ (BOŞ/PASİF KATEGORİLER GİZLENİR)
  // ---------------------------------------------------------------------------
  function applyDynamicNavigation(categories, sectors) {
    state.categories = categories;
    state.sectors = sectors;

    // Ana ürün (çanta/bardak/manuel) kategorileri: manual_count > 0 olanlar
    const manualCategories = categories.filter((c) => Number(c.manual_count ?? 0) > 0);
    const navCats = manualCategories.length > 0 ? manualCategories : categories;

    // 1. Header Kategoriler Dropdown
    document.querySelectorAll('.nav-dropdown[aria-label="Ana Ürün Kategorileri"] .nav-dropdown__list').forEach((ul) => {
      ul.innerHTML = navCats
        .map(
          (cat) =>
            `<li><a href="/kategori.html?cat=${encodeURIComponent(cat.slug)}" class="nav-dropdown__link"><span class="nav-dropdown__bullet"></span><span>${esc(cat.name)}</span></a></li>`
        )
        .join('');
    });

    // 2. Mobil Menü Ana Kategoriler
    document.querySelectorAll('.mobile-nav-group').forEach((group) => {
      const heading = group.querySelector('.mobile-nav-heading');
      if (!heading) return;
      const headingText = heading.textContent.trim();

      if (headingText === 'Ana Kategoriler') {
        group.querySelectorAll('a').forEach((a) => a.remove());
        navCats.forEach((cat) => {
          const a = document.createElement('a');
          a.href = `/kategori.html?cat=${encodeURIComponent(cat.slug)}`;
          a.className = 'mobile-nav-link';
          a.textContent = cat.name;
          group.appendChild(a);
        });
      } else if (headingText === 'Sektörel Çözümler') {
        group.querySelectorAll('a').forEach((a) => a.remove());
        sectors.forEach((sec) => {
          const a = document.createElement('a');
          a.href = `/kategori.html?sector=${encodeURIComponent(sec.slug)}`;
          a.className = 'mobile-nav-link';
          a.textContent = sec.name;
          group.appendChild(a);
        });
      }
    });

    // 3. Header Sektörler Dropdown
    document.querySelectorAll('.nav-dropdown[aria-label="Sektörel Menü"] .nav-dropdown__list').forEach((ul) => {
      ul.innerHTML = sectors
        .map(
          (sec) =>
            `<li><a href="/kategori.html?sector=${encodeURIComponent(sec.slug)}" class="nav-dropdown__link"><span class="nav-dropdown__bullet"></span><span>${esc(sec.name)}</span></a></li>`
        )
        .join('');
    });

    // 4. Footer Ana Kategoriler & Sektörel Çözümler
    document.querySelectorAll('.footer-col').forEach((col) => {
      const title = col.querySelector('.footer-col__title');
      const ul = col.querySelector('.footer-links');
      if (!title || !ul) return;
      const t = title.textContent.trim();

      if (t === 'Ana Kategoriler') {
        const promoLinkHtml =
          '<li><a href="/promosyon.html">Promosyon Ürünleri <span class="badge" style="background: var(--color-kraft-brown); color: #fff; padding: 2px 7px; border-radius: 99px; font-size: 0.68rem; margin-left: 4px;">Yeni</span></a></li>';
        ul.innerHTML =
          navCats
            .map((cat) => `<li><a href="/kategori.html?cat=${encodeURIComponent(cat.slug)}">${esc(cat.name)}</a></li>`)
            .join('') + promoLinkHtml;
      } else if (t === 'Sektörel Çözümler') {
        ul.innerHTML = sectors
          .map((sec) => `<li><a href="/kategori.html?sector=${encodeURIComponent(sec.slug)}">${esc(sec.name)}</a></li>`)
          .join('');
      }
    });

    // 5. Anasayfa Özel Üretim Çantalar Bento Kartları (#corpSeriesGrid)
    const corpGrid = document.getElementById('corpSeriesGrid');
    const corpDots = document.getElementById('corpSeriesDots');
    if (corpGrid) {
      corpGrid.innerHTML = navCats
        .map((cat, idx) => {
          const num = String(idx + 1).padStart(2, '0');
          const img = resolveAssetUrl(cat.image_url) || '/assets/images/brand/nova-pak-logo-clean.png';
          const count = Number(cat.manual_count || cat.product_count || 0);
          return `
            <a href="kategori.html?cat=${encodeURIComponent(cat.slug)}" class="corp-series-card reveal is-visible">
              <div class="corp-series-card__media overflow-hidden">
                <span class="corp-series-card__badge">${num}</span>
                <span class="corp-series-card__tag">${intFmt.format(count)} Model</span>
                <img src="${esc(img)}" alt="${esc(cat.name)}" class="corp-series-card__img w-full h-full object-cover" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='/assets/images/brand/nova-pak-logo-clean.png';" />
              </div>
              <div class="corp-series-card__body">
                <span class="corp-series-card__sub">Özel İmalat</span>
                <h3 class="corp-series-card__title">${esc(cat.name)}</h3>
                <p class="corp-series-card__desc">${esc(cat.name)} koleksiyonumuzda markanıza özel ölçü, baskı ve toptan üretim çözümleri.</p>
                <div class="corp-series-card__foot">
                  <span>Modelleri İncele</span>
                  <span>&rarr;</span>
                </div>
              </div>
            </a>
          `;
        })
        .join('');

      if (corpDots) {
        corpDots.innerHTML = navCats
          .map(
            (cat, idx) =>
              `<button type="button" class="corp-series-dot ${idx === 0 ? 'is-active' : ''}" data-index="${idx}" aria-label="${idx + 1}. Kategori: ${esc(cat.name)}"></button>`
          )
          .join('');
      }
    }

    // 6. Anasayfa Sektörel Çözümler Hızlı Keşif Gridi
    const homeSectorsEl = document.getElementById('homeSectorsGrid');
    if (homeSectorsEl) {
      homeSectorsEl.innerHTML = sectors
        .map(
          (sec) =>
            `<a href="kategori.html?sector=${encodeURIComponent(sec.slug)}" class="cat-tab-pill" style="text-align: center; justify-content: center; display: flex;">${esc(sec.name)}</a>`
        )
        .join('');
    }
  }

  // ---------------------------------------------------------------------------
  // 3. REFERANSLAR HİDRASYONU (/api/references — SAĞDA ŞEFFAF FİLİGRAN LOGO)
  // ---------------------------------------------------------------------------
  function applyReferences(references) {
    const grid = document.getElementById('cmsReferanslarGrid');
    if (!grid) return;

    if (!Array.isArray(references) || references.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:32px;opacity:0.7;">Referans kaydı bulunamadı.</div>';
      return;
    }

    grid.innerHTML = references
      .map((item, idx) => {
        const firmaAdi = String(item.company_name || '').trim();
        const aciklama = String(item.description || '').trim();
        const logoUrl = resolveAssetUrl(item.logo_url);
        const num = String(idx + 1).padStart(2, '0');

        let tagLabel = `${num} • Kurumsal Referans`;
        let titleText = firmaAdi;
        const dashSplit = firmaAdi.split(/\s+[—–-]\s+/);
        if (dashSplit.length >= 2) {
          tagLabel = `${num} • ${dashSplit[0].trim()}`;
          titleText = dashSplit.slice(1).join(' — ').trim();
        }

        const watermarkHtml = logoUrl
          ? `<img src="${esc(logoUrl)}" alt="" aria-hidden="true" class="ref-card__watermark" loading="lazy" decoding="async" />`
          : '';

        return `
          <div class="pillar-card ref-card${logoUrl ? ' ref-card--has-logo' : ''} reveal is-visible">
            ${watermarkHtml}
            <div class="ref-card__content">
              <span class="section-tag">${esc(tagLabel)}</span>
              <h3 class="pillar-card__title">${esc(titleText)}</h3>
              <p class="pillar-card__desc">${esc(aciklama)}</p>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ---------------------------------------------------------------------------
  // 4. KURUMSAL SAYFALAR HİDRASYONU (/api/corporate — 6 BÖLÜM + kurumsal.html)
  // ---------------------------------------------------------------------------
  function formatCorpHeading(text) {
    const clean = String(text || '').trim();
    if (!clean) return '';
    const words = clean.split(/\s+/);
    if (words.length >= 2) {
      const splitCount = words.length >= 4 ? 2 : 1;
      return `${esc(words.slice(0, -splitCount).join(' '))} <span>${esc(words.slice(-splitCount).join(' '))}</span>`;
    }
    return esc(clean);
  }

  function renderParagraphsHtml(text) {
    const paragraphs = String(text || '')
      .split(/\r?\n\s*\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    return paragraphs
      .map((p, idx) => `<p class="${idx === 0 ? 'corp-block__lead' : 'corp-block__text'}">${esc(p).replace(/\r?\n/g, '<br />')}</p>`)
      .join('');
  }

  function renderTeamCardHtml(item, isAccent) {
    const photoUrl = resolveAssetUrl(item.photo_url);
    const photoHtml = photoUrl
      ? `<div style="width:56px;height:56px;border-radius:50%;overflow:hidden;margin-bottom:14px;border:2px solid rgba(165,132,101,0.35);"><img src="${esc(photoUrl)}" alt="${esc(item.name)}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" /></div>`
      : '';
    return `
      <div class="corp-card${isAccent ? ' corp-card--accent' : ''}">
        ${photoHtml}
        ${item.role ? `<span class="corp-card__badge">${esc(item.role)}</span>` : ''}
        <h3 class="corp-card__title">${esc(item.name)}</h3>
        <p class="corp-card__desc">${esc(item.bio || '')}</p>
      </div>
    `;
  }

  function renderCompanyCardHtml(item) {
    const webHtml = item.website_url
      ? `<div style="margin-top:14px;"><a href="${esc(item.website_url)}" target="_blank" rel="noopener" style="font-size:0.84rem;font-weight:700;color:var(--color-kraft-brown);">Web Sitesi &rarr;</a></div>`
      : '';
    return `
      <div class="corp-card">
        ${item.sector_badge ? `<span class="corp-card__badge">${esc(item.sector_badge)}</span>` : ''}
        <h3 class="corp-card__title">${esc(item.name)}</h3>
        <p class="corp-card__desc">${esc(item.description || '')}</p>
        ${webHtml}
      </div>
    `;
  }

  function renderAwardCardHtml(item) {
    const badgeText = [item.badge, item.year].filter(Boolean).join(' • ');
    return `
      <div class="corp-card">
        ${badgeText ? `<span class="corp-card__badge">${esc(badgeText)}</span>` : ''}
        <h3 class="corp-card__title">${esc(item.title)}</h3>
        <p class="corp-card__desc">${esc(item.description || '')}</p>
      </div>
    `;
  }

  function renderFaqListHtml(faqs) {
    return faqs
      .map(
        (item, idx) => `
          <details class="faq-item"${idx === 0 ? ' open' : ''}>
            <summary class="faq-item__question">${esc(item.question)}</summary>
            <div class="faq-item__answer">${esc(item.answer).replace(/\r?\n/g, '<br />')}</div>
          </details>
        `
      )
      .join('');
  }

  function getCurrentCustomCorpSlug() {
    const qs = new URLSearchParams(window.location.search);
    const fromQuery = (qs.get('sayfa') || qs.get('slug') || '').trim().toLowerCase();
    if (fromQuery) return fromQuery;
    const m = window.location.pathname.match(/^\/kurumsal\/([^/?#]+)/i);
    return m ? decodeURIComponent(m[1]).trim().toLowerCase() : '';
  }

  function applyCorporateNavigation(pagesList) {
    if (!Array.isArray(pagesList) || pagesList.length === 0) return;

    const mainEl = document.querySelector('[data-corp-page]');
    const currentCorpAttr = mainEl ? mainEl.getAttribute('data-corp-page') : '';
    const activeSlug = currentCorpAttr === 'custom' ? getCurrentCustomCorpSlug() : currentCorpAttr;

    // 1. Header Kurumsal Açılır Menüsü (tüm sayfalarda)
    document.querySelectorAll('.nav-dropdown[aria-label="Kurumsal Alt Menüsü"] .nav-dropdown__list').forEach((ul) => {
      ul.innerHTML = pagesList
        .map(
          (p) =>
            `<li><a href="${esc(p.url)}" class="nav-dropdown__link"><span class="nav-dropdown__bullet"></span><span>${esc(p.button_label)}</span></a></li>`
        )
        .join('');
    });

    // 2. Mobil Menü "Kurumsal & Bilgi"
    document.querySelectorAll('.mobile-nav-group').forEach((group) => {
      const heading = group.querySelector('.mobile-nav-heading');
      if (!heading || !heading.textContent.includes('Kurumsal')) return;
      group.querySelectorAll('a').forEach((a) => a.remove());

      const promoA = document.createElement('a');
      promoA.href = '/promosyon.html';
      promoA.className = 'mobile-nav-link';
      promoA.innerHTML =
        'Promosyon Ürünleri <span class="badge" style="background: var(--color-kraft-brown); color: #fff; padding: 2px 7px; border-radius: 99px; font-size: 0.7rem;">Yeni</span>';
      group.appendChild(promoA);

      pagesList.forEach((p) => {
        const a = document.createElement('a');
        a.href = p.url;
        a.className = 'mobile-nav-link';
        a.textContent = p.button_label;
        group.appendChild(a);
      });

      [
        { href: '/referanslarimiz.html', label: 'Referanslarımız' },
        { href: '/iletisim.html', label: 'İletişim' },
      ].forEach((fixed) => {
        const a = document.createElement('a');
        a.href = fixed.href;
        a.className = 'mobile-nav-link';
        a.textContent = fixed.label;
        group.appendChild(a);
      });
    });

    // 3. Footer "Kurumsal" Sütunu
    document.querySelectorAll('.footer-col').forEach((col) => {
      const title = col.querySelector('.footer-col__title');
      const ul = col.querySelector('.footer-links');
      if (!title || !ul || title.textContent.trim() !== 'Kurumsal') return;
      ul.innerHTML =
        pagesList.map((p) => `<li><a href="${esc(p.url)}">${esc(p.button_label)}</a></li>`).join('') +
        '<li><a href="/referanslarimiz.html">Referanslarımız</a></li>' +
        '<li><a href="/iletisim.html">İletişim</a></li>';
    });

    // 4. Kurumsal Sayfalardaki Hızlı Geçiş Buton Çubuğu (.corp-quick-nav)
    document.querySelectorAll('.corp-quick-nav').forEach((nav) => {
      nav.innerHTML = pagesList
        .map((p) => {
          const isActive = activeSlug && p.page_key === activeSlug;
          return `<a href="${esc(p.url)}" class="corp-quick-nav__link${isActive ? ' active' : ''}">${esc(p.button_label)}</a>`;
        })
        .join('');
    });
  }

  async function applyCustomCorporatePage(data) {
    const mainEl = document.querySelector('[data-corp-page="custom"]');
    if (!mainEl) return;

    const slug = getCurrentCustomCorpSlug();
    let page = (data && data.pages && data.pages[slug]) || null;
    if (!page && slug) {
      page = await fetchCorporatePage(slug);
    }

    const bcEl = mainEl.querySelector('[data-corp-breadcrumb-current]');
    const heroTagEl = mainEl.querySelector('[data-corp-custom-hero-tag]');
    const heroTitleEl = mainEl.querySelector('[data-corp-custom-hero-title]');
    const heroDescEl = mainEl.querySelector('[data-corp-custom-hero-desc]');
    const secTagEl = mainEl.querySelector('[data-corp-custom-section-tag]');
    const secTitleEl = mainEl.querySelector('[data-corp-custom-section-title]');
    const bodyEl = mainEl.querySelector('[data-corp-custom-body]');
    const cardsEl = mainEl.querySelector('[data-corp-custom-cards]');

    if (!page) {
      document.title = 'Sayfa Bulunamadı | Nova Pak Çanta Promosyon';
      if (bcEl) bcEl.textContent = 'Bulunamadı';
      if (heroTagEl) heroTagEl.textContent = 'Kurumsal';
      if (heroTitleEl) heroTitleEl.innerHTML = 'Sayfa <span>Bulunamadı</span>';
      if (heroDescEl) heroDescEl.textContent = 'Aradığınız kurumsal sayfa kaldırılmış veya pasife alınmış olabilir.';
      if (secTagEl) secTagEl.textContent = 'Bilgilendirme';
      if (secTitleEl) secTitleEl.innerHTML = 'Diğer Kurumsal <span>Sayfalarımız</span>';
      if (bodyEl) {
        bodyEl.innerHTML =
          '<p class="corp-block__text">Yukarıdaki kurumsal menüden aktif sayfalarımıza geçebilir veya ana kurumsal sayfamızı inceleyebilirsiniz.</p><div style="margin-top:20px;"><a href="/kurumsal.html" class="btn btn--primary">Kurumsal Sayfasına Dön</a></div>';
      }
      if (cardsEl) cardsEl.style.display = 'none';
      return;
    }

    const pageTitle = page.hero_title || page.button_label || 'Kurumsal';
    document.title = `${pageTitle} | Nova Pak Çanta Promosyon`;
    if (bcEl) bcEl.textContent = page.button_label || pageTitle;
    if (heroTagEl) heroTagEl.textContent = page.hero_tag || `Kurumsal • ${page.button_label}`;
    if (heroTitleEl) heroTitleEl.innerHTML = formatCorpHeading(pageTitle);
    if (heroDescEl) {
      heroDescEl.textContent = page.hero_desc || '';
      heroDescEl.style.display = page.hero_desc ? '' : 'none';
    }
    if (secTagEl) secTagEl.textContent = page.section_tag || page.button_label || 'Kurumsal';
    if (secTitleEl) secTitleEl.innerHTML = formatCorpHeading(page.section_title || pageTitle);

    const rawBody = page.body_content || page.section_intro || '';
    if (bodyEl) {
      bodyEl.innerHTML = rawBody
        ? renderParagraphsHtml(rawBody)
        : '<p class="corp-block__text">Bu sayfa için detaylı içerik yakında eklenecektir.</p>';
    }

    const cards = Array.isArray(page.cards) ? page.cards : [];
    if (cardsEl) {
      if (cards.length > 0) {
        cardsEl.classList.remove('corp-cards-grid--2', 'corp-cards-grid--3');
        cardsEl.classList.add(cards.length === 2 ? 'corp-cards-grid--2' : 'corp-cards-grid--3');
        cardsEl.style.display = '';
        cardsEl.innerHTML = cards
          .map(
            (card) => `
              <div class="corp-card">
                ${card.badge ? `<span class="corp-card__badge">${esc(card.badge)}</span>` : ''}
                <h3 class="corp-card__title">${esc(card.title || '')}</h3>
                <p class="corp-card__desc">${esc(card.desc || '')}</p>
              </div>
            `
          )
          .join('');
      } else {
        cardsEl.style.display = 'none';
      }
    }
  }

  async function applyCorporate(data) {
    if (!data) return;

    // Tüm sayfalarda header, footer, mobil menü ve kurumsal buton çubuğunu güncelle
    applyCorporateNavigation(data.pages_list || []);

    // Ana sayfadaki S.S.S. bölümünü Kurumsal Yönetim -> S.S.S. listesinden otomatik besle
    const homeFaqEl = document.querySelector('[data-corp-faq-list="home"]');
    if (homeFaqEl) {
      const faqs = Array.isArray(data.faqs) ? data.faqs : [];
      if (faqs.length > 0) {
        homeFaqEl.innerHTML = renderFaqListHtml(faqs.slice(0, 5));
      }
    }

    const mainEl = document.querySelector('[data-corp-page]');
    if (!mainEl) return;

    const pageKey = mainEl.getAttribute('data-corp-page');
    if (pageKey === 'custom') {
      await applyCustomCorporatePage(data);
      return;
    }

    const pages = data.pages || {};
    const page = pages[pageKey];

    // kurumsal.html genel özet sayfasında pasife alınan yerleşik bölümleri gizle
    if (pageKey === 'kurumsal') {
      ['firma-profili', 'yonetim-ve-ekibimiz', 'grup-sirketleri', 'misyon-ve-vizyon', 'sponsorluklar-ve-oduller', 'sss'].forEach(
        (key) => {
          const art = document.getElementById(key);
          if (art) art.style.display = pages[key] ? '' : 'none';
        }
      );
    }

    // Tekil kurumsal sayfa hero ve bölüm başlıkları
    if (page && pageKey !== 'kurumsal') {
      const heroTag = mainEl.querySelector('.page-hero__box .section-tag');
      const heroTitle = mainEl.querySelector('.page-hero__box .page-hero__title');
      const heroDesc = mainEl.querySelector('.page-hero__box .page-hero__desc');
      if (heroTag && page.hero_tag) heroTag.textContent = page.hero_tag;
      if (heroTitle && page.hero_title) heroTitle.innerHTML = formatCorpHeading(page.hero_title);
      if (heroDesc && page.hero_desc) heroDesc.textContent = page.hero_desc;

      const secTag = mainEl.querySelector('[data-corp-section-tag]');
      const secTitle = mainEl.querySelector('[data-corp-section-title]');
      const secIntro = mainEl.querySelector('[data-corp-section-intro]');
      if (secTag && page.section_tag) secTag.textContent = page.section_tag;
      if (secTitle && page.section_title) secTitle.innerHTML = formatCorpHeading(page.section_title);
      if (secIntro && page.section_intro) secIntro.textContent = page.section_intro;
    }

    // 1. Firma Profili (firma-profili.html & kurumsal.html)
    const fp = pages['firma-profili'];
    if (fp) {
      const aboutRoot = mainEl.querySelector('[data-cms-about-root]');
      if (aboutRoot) {
        const altEl = aboutRoot.querySelector('[data-cms-about="alt_baslik"]');
        const baslikEl = aboutRoot.querySelector('[data-cms-about="baslik"]');
        const icerikEl = aboutRoot.querySelector('[data-cms-about="icerik"]');
        const gorselWrap = aboutRoot.querySelector('[data-cms-about="gorsel_wrap"]');
        const gorselImg = aboutRoot.querySelector('[data-cms-about="gorsel"]');
        const statsEl = aboutRoot.querySelector('[data-cms-about="istatistikler"]');
        const content = fp.content || {};

        if (altEl && fp.section_tag && pageKey !== 'kurumsal') altEl.textContent = fp.section_tag;
        if (baslikEl && fp.section_title && pageKey !== 'kurumsal') {
          baslikEl.innerHTML = formatCorpHeading(fp.section_title);
        }
        if (icerikEl && fp.section_intro) {
          const html = renderParagraphsHtml(fp.section_intro);
          if (html) icerikEl.innerHTML = html;
        }
        if (gorselWrap && gorselImg) {
          const imgUrl = resolveAssetUrl(content.image_url);
          if (imgUrl) {
            gorselImg.setAttribute('src', imgUrl);
            gorselWrap.style.display = 'block';
          } else {
            gorselWrap.style.display = 'none';
          }
        }
        if (statsEl && Array.isArray(content.stats) && content.stats.length > 0) {
          statsEl.innerHTML = content.stats
            .map(
              (s) => `
                <div class="corp-stat-item">
                  <span class="corp-stat-item__val">${esc(s.deger || '')}</span>
                  <span class="corp-stat-item__lbl">${esc(s.etiket || '')}</span>
                </div>
              `
            )
            .join('');
        }
      }

      const hlGrid = mainEl.querySelector('[data-corp-highlights]');
      const highlights = fp.content && Array.isArray(fp.content.highlights) ? fp.content.highlights : [];
      if (hlGrid && highlights.length > 0) {
        hlGrid.innerHTML = highlights
          .map(
            (h) => `
              <div class="corp-card">
                ${h.badge ? `<span class="corp-card__badge">${esc(h.badge)}</span>` : ''}
                <h3 class="corp-card__title">${esc(h.title || '')}</h3>
                <p class="corp-card__desc">${esc(h.desc || '')}</p>
              </div>
            `
          )
          .join('');
      }
    }

    // 2. Yönetim ve Ekibimiz
    const team = Array.isArray(data.team_members) ? data.team_members : [];
    const teamPrimaryEl = mainEl.querySelector('[data-corp-team-primary]');
    const teamAccentEl = mainEl.querySelector('[data-corp-team-accent]');
    if (teamPrimaryEl) {
      const primary = team.filter((t) => t.card_group !== 'accent');
      const accent = team.filter((t) => t.card_group === 'accent');
      teamPrimaryEl.innerHTML = primary.length
        ? primary.map((t) => renderTeamCardHtml(t, false)).join('')
        : '<div class="corp-card"><p class="corp-card__desc">Kayıt bulunamadı.</p></div>';
      if (teamAccentEl) {
        if (accent.length > 0) {
          teamAccentEl.style.display = '';
          teamAccentEl.innerHTML = accent.map((t) => renderTeamCardHtml(t, true)).join('');
        } else {
          teamAccentEl.style.display = 'none';
        }
      }
    }
    const teamOverviewEl = mainEl.querySelector('[data-corp-team-overview]');
    if (teamOverviewEl && team.length > 0) {
      const topTeam = team.filter((t) => t.card_group !== 'accent');
      const list = (topTeam.length ? topTeam : team).slice(0, 3);
      teamOverviewEl.innerHTML = list.map((t) => renderTeamCardHtml(t, false)).join('');
    }

    // 3. Grup Şirketleri
    const companies = Array.isArray(data.group_companies) ? data.group_companies : [];
    const compPrimaryEl = mainEl.querySelector('[data-corp-companies-primary]');
    const compSecondaryEl = mainEl.querySelector('[data-corp-companies-secondary]');
    if (compPrimaryEl) {
      const firstThree = companies.slice(0, 3);
      const rest = companies.slice(3);
      compPrimaryEl.innerHTML = firstThree.length
        ? firstThree.map(renderCompanyCardHtml).join('')
        : '<div class="corp-card"><p class="corp-card__desc">Kayıt bulunamadı.</p></div>';
      if (compSecondaryEl) {
        if (rest.length > 0) {
          compSecondaryEl.style.display = '';
          compSecondaryEl.innerHTML = rest.map(renderCompanyCardHtml).join('');
        } else {
          compSecondaryEl.style.display = 'none';
        }
      }
    }
    const compOverviewEl = mainEl.querySelector('[data-corp-companies-overview]');
    if (compOverviewEl && companies.length > 0) {
      compOverviewEl.innerHTML = companies.slice(0, 3).map(renderCompanyCardHtml).join('');
    }

    // 4. Misyon ve Vizyonu
    const mv = pages['misyon-ve-vizyon'];
    if (mv && mv.content) {
      const c = mv.content;
      const mvGrid = mainEl.querySelector('[data-corp-mission-vision]');
      if (mvGrid && (c.mission_title || c.vision_title)) {
        mvGrid.innerHTML = `
          <div class="corp-card corp-card--accent">
            <span class="corp-card__badge">${esc(c.mission_badge || 'Misyonumuz')}</span>
            <h3 class="corp-card__title">${esc(c.mission_title || '')}</h3>
            <p class="corp-card__desc">${esc(c.mission_desc || '')}</p>
          </div>
          <div class="corp-card corp-card--accent">
            <span class="corp-card__badge">${esc(c.vision_badge || 'Vizyonumuz')}</span>
            <h3 class="corp-card__title">${esc(c.vision_title || '')}</h3>
            <p class="corp-card__desc">${esc(c.vision_desc || '')}</p>
          </div>
        `;
      }
      const prGrid = mainEl.querySelector('[data-corp-principles]');
      const principles = Array.isArray(c.principles) ? c.principles : [];
      if (prGrid && principles.length > 0) {
        prGrid.innerHTML = principles
          .map(
            (pr) => `
              <div class="corp-card">
                ${pr.badge ? `<span class="corp-card__badge">${esc(pr.badge)}</span>` : ''}
                <h3 class="corp-card__title">${esc(pr.title || '')}</h3>
                <p class="corp-card__desc">${esc(pr.desc || '')}</p>
              </div>
            `
          )
          .join('');
      }
    }

    // 5. Sponsorluklar ve Ödüller
    const awardsAll = Array.isArray(data.awards_sponsorships) ? data.awards_sponsorships : [];
    const awardsGrid = mainEl.querySelector('[data-corp-awards-grid]');
    const sponsGrid = mainEl.querySelector('[data-corp-sponsorships-grid]');
    if (awardsGrid) {
      const awardsOnly = awardsAll.filter((a) => a.category !== 'sponsorship');
      const sponsOnly = awardsAll.filter((a) => a.category === 'sponsorship');
      awardsGrid.innerHTML = awardsOnly.length
        ? awardsOnly.map(renderAwardCardHtml).join('')
        : '<div class="corp-card"><p class="corp-card__desc">Kayıt bulunamadı.</p></div>';
      if (sponsGrid) {
        if (sponsOnly.length > 0) {
          sponsGrid.style.display = '';
          sponsGrid.innerHTML = sponsOnly.map(renderAwardCardHtml).join('');
        } else {
          sponsGrid.style.display = 'none';
        }
      }
    }
    const awardsOverview = mainEl.querySelector('[data-corp-awards-overview]');
    if (awardsOverview && awardsAll.length > 0) {
      awardsOverview.innerHTML = awardsAll.slice(0, 3).map(renderAwardCardHtml).join('');
    }

    // 6. Sıkça Sorulan Sorular
    const faqs = Array.isArray(data.faqs) ? data.faqs : [];
    const faqListEl = mainEl.querySelector('[data-corp-faq-list]');
    if (faqListEl && faqs.length > 0) {
      const list = pageKey === 'kurumsal' ? faqs.slice(0, 4) : faqs;
      faqListEl.innerHTML = renderFaqListHtml(list);
    }
  }

  // ---------------------------------------------------------------------------
  // Global API Köprüsü & Otomatik Başlatma
  // ---------------------------------------------------------------------------
  window.NOVA_PAK_API = {
    esc,
    resolveAssetUrl,
    fetchSettings,
    fetchCategories,
    fetchSectors,
    fetchProducts,
    fetchReferences,
    fetchCorporate,
    fetchCorporatePage,
    buildPriceHtml,
    buildStockBadgeHtml,
    buildWhatsAppQuoteUrl,
    openProductDetailModal,
    formatPriceNumber,
    getState: () => state,
  };

  async function bootStorefront() {
    const tasks = [
      fetchSettings().then(applySettings),
      Promise.all([fetchCategories(), fetchSectors()]).then(([cats, secs]) => {
        applyDynamicNavigation(cats, secs);
      }),
      fetchCorporate().then(applyCorporate),
    ];

    if (document.getElementById('cmsReferanslarGrid')) {
      tasks.push(fetchReferences().then(applyReferences));
    }

    await Promise.all(tasks);
    window.dispatchEvent(new CustomEvent('novapak:storefront-ready', { detail: state }));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootStorefront);
  } else {
    bootStorefront();
  }
})();
