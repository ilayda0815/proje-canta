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
        </div>
      </div>
    `;

    const mainImgEl = body.querySelector('.np-modal__main-img');
    body.querySelectorAll('.np-modal__thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        body.querySelectorAll('.np-modal__thumb').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        if (mainImgEl) mainImgEl.src = btn.getAttribute('data-img') || mainImg;
      });
    });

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
    if (waDigits) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
        const prevHref = a.getAttribute('href') || '';
        const qIndex = prevHref.indexOf('?');
        const queryPart = qIndex >= 0 ? prevHref.slice(qIndex) : '';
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
            `<li><a href="kategori.html?cat=${encodeURIComponent(cat.slug)}" class="nav-dropdown__link"><span class="nav-dropdown__bullet"></span><span>${esc(cat.name)}</span></a></li>`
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
          a.href = `kategori.html?cat=${encodeURIComponent(cat.slug)}`;
          a.className = 'mobile-nav-link';
          a.textContent = cat.name;
          group.appendChild(a);
        });
      } else if (headingText === 'Sektörel Çözümler') {
        group.querySelectorAll('a').forEach((a) => a.remove());
        sectors.forEach((sec) => {
          const a = document.createElement('a');
          a.href = `kategori.html?sector=${encodeURIComponent(sec.slug)}`;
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
            `<li><a href="kategori.html?sector=${encodeURIComponent(sec.slug)}" class="nav-dropdown__link"><span class="nav-dropdown__bullet"></span><span>${esc(sec.name)}</span></a></li>`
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
          '<li><a href="promosyon.html">Promosyon Ürünleri <span class="badge" style="background: var(--color-kraft-brown); color: #fff; padding: 2px 7px; border-radius: 99px; font-size: 0.68rem; margin-left: 4px;">Yeni</span></a></li>';
        ul.innerHTML =
          navCats
            .map((cat) => `<li><a href="kategori.html?cat=${encodeURIComponent(cat.slug)}">${esc(cat.name)}</a></li>`)
            .join('') + promoLinkHtml;
      } else if (t === 'Sektörel Çözümler') {
        ul.innerHTML = sectors
          .map((sec) => `<li><a href="kategori.html?sector=${encodeURIComponent(sec.slug)}">${esc(sec.name)}</a></li>`)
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
