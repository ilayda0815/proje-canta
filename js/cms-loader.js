/**
 * Nova Pak — Pages CMS JSON İçerik Yükleyici (data/*.json)
 *
 * Yönetilen JSON dosyaları:
 *   - ./data/ayarlar.json     (Hero başlık/açıklama, telefon, WhatsApp, e-posta, adres, Instagram)
 *   - ./data/urunler.json     (Yeni çanta / özel ürün listesi — aktif: true olanlar kataloğa eklenir)
 *   - ./data/referanslar.json (Referanslar listesi — firma_adi, logo, aciklama)
 *   - ./data/hakkimizda.json  (Firma Profili / Kurumsal — baslik, alt_baslik, icerik, gorsel, istatistikler)
 *
 * NOT: promosyonlar.json ve XML otomasyonu bu modülden tamamen bağımsızdır.
 */

(function () {
  'use strict';

  const CATEGORY_ALIASES = {
    'tela-canta': 'tela-canta',
    'tela çanta': 'tela-canta',
    'tela': 'tela-canta',
    'ham-bez': 'ham-bez',
    'ham bez': 'ham-bez',
    'ham bez çanta': 'ham-bez',
    'bez çanta': 'ham-bez',
    'laminasyon': 'laminasyon',
    'laminasyon çanta': 'laminasyon',
    'laminasyon 3d': 'laminasyon',
    'dikisli-canta': 'dikisli-canta',
    'dikişli çanta': 'dikisli-canta',
    'dikisli': 'dikisli-canta',
    'karton-bardak': 'karton-bardak',
    'karton bardak': 'karton-bardak',
    'bardak': 'karton-bardak',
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
    if (/^(https?:)?\/\//i.test(val) || val.startsWith('data:')) {
      return val;
    }
    if (val.startsWith('/canta/')) {
      return './' + val.slice('/canta/'.length);
    }
    if (val.startsWith('/')) {
      return '.' + val;
    }
    if (val.startsWith('./') || val.startsWith('../')) {
      return val;
    }
    return './' + val;
  }

  function normalizeCategorySlug(rawCat) {
    const raw = String(rawCat || '').trim();
    if (!raw) return 'tela-canta';
    const lowered = raw.toLocaleLowerCase('tr-TR');
    if (CATEGORY_ALIASES[lowered]) return CATEGORY_ALIASES[lowered];

    const trMap = {
      ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u',
    };
    const slug = lowered
      .split('')
      .map((ch) => trMap[ch] || ch)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return CATEGORY_ALIASES[slug] || slug || 'tela-canta';
  }

  function cleanDigits(str) {
    return String(str || '').replace(/\D+/g, '');
  }

  function formatWaDigits(raw) {
    let digits = cleanDigits(raw);
    if (!digits) return '';
    if (digits.startsWith('0') && digits.length === 11) {
      digits = '9' + digits;
    } else if (digits.length === 10 && digits.startsWith('5')) {
      digits = '90' + digits;
    }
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

  async function fetchJsonSafe(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json();
    } catch (_err) {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // 1. AYARLAR.JSON UYGULAMA (TÜM SAYFALAR)
  // ---------------------------------------------------------------------------
  function applyAyarlar(ayarlar) {
    if (!ayarlar || typeof ayarlar !== 'object') return;

    const telefon = String(ayarlar.telefon || '').trim();
    const telefonDigits = formatWaDigits(telefon);
    const waDigits = formatWaDigits(ayarlar.whatsapp || telefon);
    const waDisplay = formatPhoneDisplay(ayarlar.whatsapp || telefon);
    const email = String(ayarlar.email || '').trim();
    const adres = String(ayarlar.adres || '').trim();
    const ig = normalizeInstagram(ayarlar.instagram);

    // Katalog şirket bilgisini güncelle (dinamik Teklif Al butonları bunu kullanır)
    if (window.NOVA_PAK_CATALOG && window.NOVA_PAK_CATALOG.company) {
      const comp = window.NOVA_PAK_CATALOG.company;
      if (telefon) comp.phone = telefon;
      if (waDigits) comp.whatsapp = waDigits;
      if (email) comp.email = email;
      if (adres) comp.address = adres.replace(/\r?\n/g, ' — ');
      if (ig) {
        comp.instagram = ig.username;
        comp.instagramUrl = ig.url;
      }
    }

    // Hero başlık ve açıklama (index.html 1. Slayt)
    if (ayarlar.hero_baslik) {
      const heroTitleEl = document.querySelector('[data-cms="hero_baslik"]');
      if (heroTitleEl) {
        heroTitleEl.innerHTML = formatTwoToneHeading(ayarlar.hero_baslik, 'hero-title__brand');
      }
      const heroTagTitleEl = document.querySelector('[data-cms="hero_tag_baslik"]');
      if (heroTagTitleEl) {
        heroTagTitleEl.textContent = String(ayarlar.hero_baslik).trim();
      }
    }

    if (ayarlar.hero_aciklama) {
      const heroDescEl = document.querySelector('[data-cms="hero_aciklama"]');
      if (heroDescEl) {
        heroDescEl.textContent = String(ayarlar.hero_aciklama).trim();
      }
    }

    // Tüm telefon linkleri
    if (telefon && telefonDigits) {
      document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
        a.setAttribute('href', `tel:+${telefonDigits}`);
        const innerSpan = a.querySelector('span');
        if (innerSpan) {
          innerSpan.textContent = telefon;
        } else {
          a.textContent = telefon;
        }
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

    // Tüm e-posta linkleri
    if (email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
        a.setAttribute('href', `mailto:${email}`);
        a.textContent = email;
      });
    }

    // Tüm Instagram linkleri
    if (ig) {
      document.querySelectorAll('a[href*="instagram.com"]').forEach((a) => {
        a.setAttribute('href', ig.url);
        a.textContent = ig.handle;
      });
    }

    // Footer adresi ve İletişim sayfası adres blokları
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

      const lines = adres
        .split(/\r?\n|\s*\|\s*/)
        .map((l) => l.trim())
        .filter(Boolean);

      const officeLine = lines.find((l) => /^ofis\s*:/i.test(l)) || lines[0] || '';
      const factoryLine = lines.find((l) => /^fabrika\s*:/i.test(l)) || (lines.length > 1 ? lines[1] : '');

      const officeEl = document.querySelector('[data-cms="adres_ofis"]');
      if (officeEl && officeLine) {
        const cleanOffice = officeLine.replace(/^ofis\s*:\s*/i, '');
        officeEl.innerHTML = `<strong style="color: var(--color-primary-navy);">NOVA PAK ÇANTA &amp; PROMOSYON</strong><br />${esc(cleanOffice)}`;
      }

      const factoryEl = document.querySelector('[data-cms="adres_fabrika"]');
      if (factoryEl && factoryLine) {
        const cleanFactory = factoryLine.replace(/^fabrika\s*:\s*/i, '');
        factoryEl.textContent = cleanFactory;
      }
    }

    window.NOVA_PAK_SETTINGS = ayarlar;
    window.dispatchEvent(new CustomEvent('novapak:cms-settings-updated', { detail: ayarlar }));
  }

  // ---------------------------------------------------------------------------
  // 2. URUNLER.JSON UYGULAMA (ANASAYFA & KATEGORİ KATALOĞU)
  // ---------------------------------------------------------------------------
  function applyUrunler(rawData) {
    if (!rawData || !window.NOVA_PAK_CATALOG || !Array.isArray(window.NOVA_PAK_CATALOG.products)) {
      return;
    }

    const list = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData.urunler)
      ? rawData.urunler
      : [];

    if (list.length === 0) return;

    const catalog = window.NOVA_PAK_CATALOG;
    const existingByName = new Map();
    catalog.products.forEach((p, idx) => {
      existingByName.set(String(p.name || '').trim().toLocaleLowerCase('tr-TR'), idx);
    });

    const newCustomItems = [];
    const inactiveNames = new Set();
    let customSeq = 1;

    list.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const ad = String(item.ad || '').trim();
      if (!ad) return;

      const isActive = item.aktif !== false;
      const normName = ad.toLocaleLowerCase('tr-TR');
      const catSlug = normalizeCategorySlug(item.kategori);
      const olcuOzellik = String(item.olcu_ozellik || '').trim();
      const aciklama = String(item.aciklama || '').trim() || 'Markanıza özel baskı ve ölçü seçenekleriyle üretilen özel çanta modeli.';
      const gorsel = resolveAssetUrl(item.gorsel) || './assets/images/brand/nova-pak-logo-clean.png';

      // Bilinmeyen yeni kategori girildiyse dinamik olarak ekle
      if (!catalog.categories.some((c) => c.id === catSlug)) {
        const catTitle = String(item.kategori || '').trim() || 'Özel Üretim';
        catalog.categories.push({
          id: catSlug,
          slug: catSlug,
          title: catTitle,
          shortDesc: `${catTitle} kategorisindeki özel üretim ürünlerimiz.`,
          heroDesc: `${catTitle} kategorisindeki özel üretim ürünlerimiz.`,
          badge: catTitle,
          tag: `${catTitle.toLocaleUpperCase('tr-TR')} KOLEKSİYONU`,
          featuredImage: gorsel,
          subcategories: [],
        });
      }

      if (existingByName.has(normName)) {
        const idx = existingByName.get(normName);
        if (!isActive) {
          inactiveNames.add(normName);
        } else {
          const target = catalog.products[idx];
          target.name = ad;
          target.category = catSlug;
          if (olcuOzellik) {
            target.badge = olcuOzellik;
            target.subcategoryTitle = target.subcategoryTitle || olcuOzellik;
          }
          target.description = aciklama;
          if (item.gorsel) {
            target.image = gorsel;
          }
          target.featured = true;
        }
      } else if (isActive) {
        const code = `NP-OZEL-${String(customSeq++).padStart(2, '0')}`;
        newCustomItems.push({
          id: code,
          name: ad,
          category: catSlug,
          subcategory: '',
          subcategoryTitle: olcuOzellik,
          sectors: [],
          badge: olcuOzellik || 'Özel Ürün',
          image: gorsel,
          description: aciklama,
          featured: true,
          cmsCustom: true,
        });
      }
    });

    if (inactiveNames.size > 0) {
      catalog.products = catalog.products.filter(
        (p) => !inactiveNames.has(String(p.name || '').trim().toLocaleLowerCase('tr-TR'))
      );
    }

    if (newCustomItems.length > 0) {
      catalog.products = newCustomItems.concat(catalog.products);
    }

    // Anasayfadaki kategori kartlarının model sayılarını güncelle
    document.querySelectorAll('#corpSeriesGrid .corp-series-card').forEach((card) => {
      const href = card.getAttribute('href') || '';
      const match = href.match(/cat=([^&]+)/);
      if (!match) return;
      const catId = decodeURIComponent(match[1]);
      const count = catalog.products.filter((p) => p.category === catId).length;
      const tagEl = card.querySelector('.corp-series-card__tag');
      if (tagEl && count > 0) {
        tagEl.textContent = `${count} Model`;
      }
    });

    window.dispatchEvent(new CustomEvent('novapak:cms-products-updated', { detail: { catalog } }));
  }

  // ---------------------------------------------------------------------------
  // 3. REFERANSLAR.JSON UYGULAMA (REFERANSLARIMIZ.HTML)
  // ---------------------------------------------------------------------------
  function applyReferanslar(rawData) {
    const grid = document.getElementById('cmsReferanslarGrid');
    if (!grid || !rawData) return;

    const list = Array.isArray(rawData)
      ? rawData
      : Array.isArray(rawData.referanslar)
      ? rawData.referanslar
      : [];

    if (list.length === 0) return;

    grid.innerHTML = list
      .map((item, idx) => {
        const firmaAdi = String(item.firma_adi || '').trim();
        const aciklama = String(item.aciklama || '').trim();
        const logoUrl = resolveAssetUrl(item.logo);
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
  // 4. HAKKIMIZDA.JSON UYGULAMA (FİRMA-PROFİLİ.HTML & KURUMSAL.HTML)
  // ---------------------------------------------------------------------------
  function applyHakkimizda(data) {
    const root = document.querySelector('[data-cms-about-root]');
    if (!root || !data || typeof data !== 'object') return;

    const altBaslikEl = root.querySelector('[data-cms-about="alt_baslik"]');
    if (altBaslikEl && data.alt_baslik) {
      altBaslikEl.textContent = String(data.alt_baslik).trim();
    }

    const baslikEl = root.querySelector('[data-cms-about="baslik"]');
    if (baslikEl && data.baslik) {
      baslikEl.innerHTML = formatTwoToneHeading(data.baslik, '');
    }

    const icerikEl = root.querySelector('[data-cms-about="icerik"]');
    if (icerikEl && data.icerik) {
      const paragraphs = String(data.icerik)
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      if (paragraphs.length > 0) {
        icerikEl.innerHTML = paragraphs
          .map((p, idx) => {
            const cls = idx === 0 ? 'corp-block__lead' : 'corp-block__text';
            const html = esc(p).replace(/\r?\n/g, '<br />');
            return `<p class="${cls}">${html}</p>`;
          })
          .join('');
      }
    }

    const gorselWrap = root.querySelector('[data-cms-about="gorsel_wrap"]');
    const gorselImg = root.querySelector('[data-cms-about="gorsel"]');
    if (gorselWrap && gorselImg) {
      const imgUrl = resolveAssetUrl(data.gorsel);
      if (imgUrl) {
        gorselImg.setAttribute('src', imgUrl);
        gorselImg.setAttribute('alt', String(data.baslik || 'Nova Pak Kurumsal').trim());
        gorselWrap.style.display = 'block';
      } else {
        gorselWrap.style.display = 'none';
      }
    }

    const statsEl = root.querySelector('[data-cms-about="istatistikler"]');
    if (statsEl && Array.isArray(data.istatistikler) && data.istatistikler.length > 0) {
      statsEl.innerHTML = data.istatistikler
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
  }

  // ---------------------------------------------------------------------------
  // BAŞLATMA
  // ---------------------------------------------------------------------------
  async function initCmsContent() {
    const tasks = [];

    // 1. Ayarlar (her sayfada)
    tasks.push(
      fetchJsonSafe('./data/ayarlar.json').then((data) => {
        if (data) applyAyarlar(data);
      })
    );

    // 2. Ürünler (yalnızca ürün vitrini / kataloğu bulunan sayfalarda)
    if (
      window.NOVA_PAK_CATALOG &&
      (document.getElementById('homeProductsGrid') ||
        document.getElementById('productsGrid') ||
        document.getElementById('corpSeriesGrid'))
    ) {
      tasks.push(
        fetchJsonSafe('./data/urunler.json').then((data) => {
          if (data) applyUrunler(data);
        })
      );
    }

    // 3. Referanslar (yalnızca referanslarimiz.html)
    if (document.getElementById('cmsReferanslarGrid')) {
      tasks.push(
        fetchJsonSafe('./data/referanslar.json').then((data) => {
          if (data) applyReferanslar(data);
        })
      );
    }

    // 4. Hakkımızda (firma-profili.html & kurumsal.html)
    if (document.querySelector('[data-cms-about-root]')) {
      tasks.push(
        fetchJsonSafe('./data/hakkimizda.json').then((data) => {
          if (data) applyHakkimizda(data);
        })
      );
    }

    await Promise.all(tasks);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCmsContent);
  } else {
    initCmsContent();
  }
})();
