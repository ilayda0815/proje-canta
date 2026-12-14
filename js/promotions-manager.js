/**
 * NOVA PAK — Promosyon Ürünleri Dinamik Katalog Motoru (promosyon.html)
 *
 * Özellikler:
 * - ./promosyonlar.json dosyasındaki ana kategori ve alt kategorileri otomatik okur
 * - Her ana kategori ve alt kategori yanında canlı ürün sayısını gösterir
 * - Ana kategori seçildiğinde yalnızca ona bağlı alt kategorileri listeler
 * - Ürün adı / ürün kodu ile anlık arama + şeffaf fiyata göre (artan/azalan) sıralama menüsü
 * - İlk açılışta 24 ürün yükler; "Daha Fazla Göster" ile mevcut DOM'u sıfırlamadan +24 ekler
 * - Tüm ürün görsellerinde loading="lazy" ve decoding="async" kullanır
 */

class PromotionCatalogManager {
  constructor(options = {}) {
    this.options = {
      dataUrl: '/api/products?source=xml&limit=1000',
      containerId: 'promotionProductsGrid',
      emptyStateId: 'promotionEmptyState',
      noResultsId: 'promotionNoResults',
      countId: 'promotionCountText',
      categoriesSectionId: 'promoCategoriesSection',
      catTabsId: 'promoCatTabsBar',
      subcatTabsId: 'promoSubcatTabsBar',
      activeFiltersId: 'promoActiveFiltersBar',
      searchInputId: 'promoSearchInput',
      sortDropdownId: 'promoSortDropdown',
      sortBtnId: 'promoSortBtn',
      sortLabelId: 'promoSortLabel',
      sortMenuId: 'promoSortMenu',
      loadMoreWrapId: 'promoLoadMoreWrap',
      loadMoreBtnId: 'promoLoadMoreBtn',
      loadMoreStatusId: 'promoLoadMoreStatus',
      loadMoreFillId: 'promoLoadMoreFill',
      toolbarId: 'promoCatalogToolbar',
      whatsappNumber: '905305684416',
      pageSize: 24,
      ...options
    };

    this.allItems = [];
    this.filteredItems = [];
    this.currentCategory = 'all';
    this.currentSubcategory = 'all';
    this.currentSort = 'default';
    this.renderedCount = 0;

    this.priceFormatter = new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    this.intFormatter = new Intl.NumberFormat('tr-TR');
  }

  init() {
    this.container = document.getElementById(this.options.containerId);
    this.emptyState = document.getElementById(this.options.emptyStateId);
    this.noResults = document.getElementById(this.options.noResultsId);
    this.countText = document.getElementById(this.options.countId);
    this.categoriesSection = document.getElementById(this.options.categoriesSectionId);
    this.catCarousel = document.getElementById('promoCatCarousel');
    this.catPrevBtn = document.getElementById('promoCatPrev');
    this.catNextBtn = document.getElementById('promoCatNext');
    this.catTabsBar = document.getElementById(this.options.catTabsId);
    this.subcatTabsBar = document.getElementById(this.options.subcatTabsId);
    this.activeFiltersBar = document.getElementById(this.options.activeFiltersId);
    this.searchInput = document.getElementById(this.options.searchInputId);
    this.sortDropdown = document.getElementById(this.options.sortDropdownId);
    this.sortBtn = document.getElementById(this.options.sortBtnId);
    this.sortLabel = document.getElementById(this.options.sortLabelId);
    this.sortMenu = document.getElementById(this.options.sortMenuId);
    this.loadMoreWrap = document.getElementById(this.options.loadMoreWrapId);
    this.loadMoreBtn = document.getElementById(this.options.loadMoreBtnId);
    this.loadMoreStatus = document.getElementById(this.options.loadMoreStatusId);
    this.loadMoreFill = document.getElementById(this.options.loadMoreFillId);
    this.toolbar = document.getElementById(this.options.toolbarId);

    this.bindEvents();
    this.loadFromJson(this.options.dataUrl);
  }

  readUrlState() {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('cat') || 'all';
    const sub = params.get('sub') || 'all';
    const sort = params.get('sort') || 'default';

    const validCats = new Set(this.allItems.map((i) => i.ana_kategori));
    const slugMatch = this.allItems.find((i) => i.category_slug === cat);
    this.currentCategory =
      cat !== 'all' && validCats.has(cat)
        ? cat
        : slugMatch
        ? slugMatch.ana_kategori
        : 'all';

    if (this.currentCategory !== 'all' && sub !== 'all') {
      const validSubs = new Set(
        this.allItems
          .filter((i) => i.ana_kategori === this.currentCategory && i.alt_kategori)
          .map((i) => i.alt_kategori)
      );
      this.currentSubcategory = validSubs.has(sub) ? sub : 'all';
    } else {
      this.currentSubcategory = 'all';
    }

    const validSorts = new Set(['default', 'price-asc', 'price-desc', 'stock-desc', 'name-asc']);
    this.currentSort = validSorts.has(sort) ? sort : 'default';
  }

  syncUrl() {
    if (!(window.history && window.history.replaceState)) return;
    const url = new URL(window.location);

    if (this.currentCategory !== 'all') url.searchParams.set('cat', this.currentCategory);
    else url.searchParams.delete('cat');

    if (this.currentSubcategory !== 'all') url.searchParams.set('sub', this.currentSubcategory);
    else url.searchParams.delete('sub');

    if (this.currentSort !== 'default') url.searchParams.set('sort', this.currentSort);
    else url.searchParams.delete('sort');

    window.history.replaceState({}, '', url);
  }

  bindEvents() {
    // Anlık Arama (Debounce)
    if (this.searchInput) {
      let timer;
      this.searchInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          this.applyFiltersAndRender();
        }, 180);
      });
    }

    // Şeffaf Sıralama Açılır Menüsü
    if (this.sortBtn && this.sortDropdown) {
      this.sortBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = !this.sortDropdown.classList.contains('is-open');
        this.sortDropdown.classList.toggle('is-open', willOpen);
        this.sortBtn.setAttribute('aria-expanded', String(willOpen));
      });

      document.addEventListener('click', (e) => {
        if (!this.sortDropdown.contains(e.target)) {
          this.closeSortDropdown();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          this.closeSortDropdown();
        }
      });
    }

    // Daha Fazla Göster (Artımlı DOM ekleme: mevcut kartları bozmadan +24 kart ekler)
    if (this.loadMoreBtn) {
      this.loadMoreBtn.addEventListener('click', () => {
        this.appendNextBatch();
      });
    }

    // Kategori Karuseli İleri / Geri Ok Kontrolleri, Fare Kenar Kaydırma ve Kenar Maskesi
    if (this.catTabsBar) {
      this._edgeRafId = null;
      this._edgeTargetVelocity = 0;
      this._edgeCurrentVelocity = 0;
      this._edgeLastTs = 0;
      this._edgePauseUntil = 0;

      const stepScroll = (dir) => {
        this.stopEdgeScroll(true);
        this._edgePauseUntil = performance.now() + 550;
        const amount = Math.max(360, Math.round(this.catTabsBar.clientWidth * 0.72));
        this.catTabsBar.scrollBy({ left: dir * amount, behavior: 'smooth' });
      };

      if (this.catPrevBtn) {
        this.catPrevBtn.addEventListener('click', () => stepScroll(-1));
      }
      if (this.catNextBtn) {
        this.catNextBtn.addEventListener('click', () => stepScroll(1));
      }

      const hoverTarget = this.catCarousel || this.catTabsBar;
      hoverTarget.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        if (performance.now() < this._edgePauseUntil) return;

        const rect = hoverTarget.getBoundingClientRect();
        if (!rect.width) return;

        const maxScroll = this.catTabsBar.scrollWidth - this.catTabsBar.clientWidth;
        if (maxScroll <= 4) {
          this._edgeTargetVelocity = 0;
          return;
        }

        const relX = e.clientX - rect.left;
        const edgeZone = Math.min(185, Math.max(96, rect.width * 0.16));
        const minSpeed = 105; // px/sn
        const maxSpeed = 540; // px/sn

        let targetVel = 0;
        if (relX < edgeZone && this.catTabsBar.scrollLeft > 0) {
          const ratio = Math.min(1, Math.max(0, (edgeZone - relX) / edgeZone));
          const eased = ratio * ratio;
          targetVel = -(minSpeed + (maxSpeed - minSpeed) * eased);
        } else if (relX > rect.width - edgeZone && this.catTabsBar.scrollLeft < maxScroll) {
          const ratio = Math.min(1, Math.max(0, (relX - (rect.width - edgeZone)) / edgeZone));
          const eased = ratio * ratio;
          targetVel = minSpeed + (maxSpeed - minSpeed) * eased;
        }

        this._edgeTargetVelocity = targetVel;
        if (targetVel !== 0 && !this._edgeRafId) {
          this.startEdgeScrollLoop();
        }
      });

      hoverTarget.addEventListener('pointerleave', () => {
        this._edgeTargetVelocity = 0;
      });

      hoverTarget.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.stopEdgeScroll(true);
        this._edgePauseUntil = performance.now() + 650;
      });

      this.catTabsBar.addEventListener('scroll', () => this.updateCarouselEdges(), { passive: true });
      window.addEventListener('resize', () => this.updateCarouselEdges(), { passive: true });
    }

    // Sonuç yok ekranı sıfırlama butonu
    const resetBtn = document.getElementById('promoResetFiltersBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetFilters());
    }

    // Dış event desteği & dinamik WhatsApp ayarı
    window.addEventListener('novaPak:addPromotions', (e) => {
      if (Array.isArray(e.detail)) {
        this.setItems(e.detail);
      }
    });

    window.addEventListener('novapak:settings-loaded', () => {
      if (window.NOVA_PAK_API) {
        const wa = window.NOVA_PAK_API.getState().whatsapp;
        if (wa) this.options.whatsappNumber = wa;
      }
      if (this.allItems.length > 0) this.applyFiltersAndRender();
    });
  }

  closeSortDropdown() {
    if (!this.sortDropdown) return;
    this.sortDropdown.classList.remove('is-open');
    if (this.sortBtn) this.sortBtn.setAttribute('aria-expanded', 'false');
  }

  async loadFromJson(url) {
    try {
      if (window.NOVA_PAK_API) {
        const wa = window.NOVA_PAK_API.getState().whatsapp;
        if (wa) this.options.whatsappNumber = wa;
      }
      const response = await fetch(url, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const rawList = Array.isArray(data) ? data : data.products || data.urunler || [];
      this.setItems(rawList);
    } catch (err) {
      console.warn('Promosyon API yüklenemedi:', err);
      this.setItems([]);
    }
  }

  normalizeItem(raw) {
    const stockNum = Number(raw.stock ?? raw.stok ?? 0);
    const basePrice = Number(raw.base_price ?? raw.fiyat ?? raw.price ?? 0);
    const finalPrice = Number(raw.final_price ?? basePrice);
    const discRate = Number(raw.effective_discount_rate ?? 0);
    const specsStr = String(raw.specs || '');
    const specParts = specsStr.split('|').map((s) => s.trim()).filter(Boolean);
    const kodFromSpecs = (specParts.find((s) => /^Kod:/i.test(s)) || '').replace(/^Kod:\s*/i, '').trim();
    const subFromSpecs = specParts.find((s) => !/^(Kod:|Para Birimi:|KDV)/i.test(s)) || '';

    return {
      rawProduct: raw,
      id: String(raw.id || raw.sku || ''),
      sku: String(raw.sku || raw.kod || ''),
      kod: String(kodFromSpecs || raw.kod || raw.sku || ''),
      urun_adi: String(raw.name || raw.urun_adi || '').trim(),
      kategori: String(raw.category_name || raw.kategori || '').trim(),
      category_slug: String(raw.category_slug || ''),
      ana_kategori: String(raw.category_name || raw.ana_kategori || 'Genel Promosyon').trim(),
      alt_kategori: String(subFromSpecs || raw.alt_kategori || '').trim(),
      base_price: Number.isFinite(basePrice) ? basePrice : 0,
      fiyat: Number.isFinite(finalPrice) ? finalPrice : 0,
      effective_discount_rate: Number.isFinite(discRate) ? discRate : 0,
      para_birimi: 'TL',
      kdv_orani: 20,
      aciklama: String(raw.description || raw.aciklama || '').trim(),
      stok: Number.isFinite(stockNum) ? stockNum : 0,
      stok_durumu: stockNum > 0 ? 'Stokta' : 'Stok Sorunuz / Tükendi',
      gorsel_url: String(raw.image_url || raw.gorsel_url || '').trim(),
    };
  }

  setItems(rawItems = []) {
    this.allItems = (Array.isArray(rawItems) ? rawItems : [])
      .map((item) => this.normalizeItem(item))
      .filter((item) => item.urun_adi);

    if (this.allItems.length === 0) {
      if (this.toolbar) this.toolbar.style.display = 'none';
      if (this.categoriesSection) this.categoriesSection.style.display = 'none';
      if (this.catTabsBar) this.catTabsBar.style.display = 'none';
      if (this.subcatTabsBar) this.subcatTabsBar.style.display = 'none';
      if (this.activeFiltersBar) this.activeFiltersBar.style.display = 'none';
      if (this.container) this.container.style.display = 'none';
      if (this.loadMoreWrap) this.loadMoreWrap.style.display = 'none';
      if (this.noResults) this.noResults.style.display = 'none';
      if (this.emptyState) this.emptyState.style.display = 'flex';
      return;
    }

    if (this.emptyState) this.emptyState.style.display = 'none';
    if (this.categoriesSection) this.categoriesSection.style.display = 'block';
    if (this.toolbar) this.toolbar.style.display = 'flex';

    this.readUrlState();
    this.renderSortMenu();
    this.renderCategoryTabs();
    this.renderSubcategoryTabs();
    this.applyFiltersAndRender();
  }

  resetFilters() {
    this.currentCategory = 'all';
    this.currentSubcategory = 'all';
    this.currentSort = 'default';
    if (this.searchInput) this.searchInput.value = '';
    this.syncUrl();
    this.renderSortMenu();
    this.renderCategoryTabs();
    this.renderSubcategoryTabs();
    this.applyFiltersAndRender();
  }

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  renderSortMenu() {
    if (!this.sortMenu || !this.sortLabel) return;

    const options = [
      { id: 'default', label: 'Varsayılan Sıralama' },
      { id: 'price-asc', label: 'Fiyat: Düşükten Yükseğe' },
      { id: 'price-desc', label: 'Fiyat: Yüksekten Düşüğe' },
      { id: 'stock-desc', label: 'Stok: En Yüksek' },
      { id: 'name-asc', label: 'İsim: A → Z' }
    ];

    const currentOpt = options.find((o) => o.id === this.currentSort) || options[0];
    this.sortLabel.textContent = `Sıralama: ${currentOpt.label}`;
    if (this.sortBtn) {
      this.sortBtn.classList.toggle('has-selection', this.currentSort !== 'default');
    }

    this.sortMenu.innerHTML = `
      <div class="sector-dropdown__head">Ürünleri Sırala</div>
      <div class="sector-dropdown__list">
        ${options
          .map((opt) => {
            const isSelected = opt.id === this.currentSort;
            return `
              <button
                type="button"
                class="sector-dropdown__option ${isSelected ? 'is-selected' : ''}"
                data-sort-id="${opt.id}"
                role="option"
                aria-selected="${isSelected}"
              >
                <span class="sector-dropdown__bullet"></span>
                <span class="sector-dropdown__text">${opt.label}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    this.sortMenu.querySelectorAll('.sector-dropdown__option').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.currentSort = btn.getAttribute('data-sort-id') || 'default';
        this.closeSortDropdown();
        this.syncUrl();
        this.renderSortMenu();
        this.applyFiltersAndRender();
      });
    });
  }

  slugifyCategory(name) {
    const trMap = {
      ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i', I: 'i',
      ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u'
    };
    return String(name || '')
      .split('')
      .map((ch) => trMap[ch] || ch)
      .join('')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  getCategoryImage(catName, fallbackUrl) {
    if (catName === 'all') {
      return './assets/images/categories/tum-promosyonlar.webp';
    }
    const slug = this.slugifyCategory(catName);
    if (!slug) {
      return fallbackUrl || './assets/images/brand/nova-pak-logo-clean.png';
    }
    return `./assets/images/categories/${slug}.webp`;
  }

  renderCategoryTabs() {
    if (!this.catTabsBar) return;

    const counts = new Map();
    const firstImages = new Map();

    this.allItems.forEach((item) => {
      counts.set(item.ana_kategori, (counts.get(item.ana_kategori) || 0) + 1);
      if (!firstImages.has(item.ana_kategori) && item.gorsel_url) {
        firstImages.set(item.ana_kategori, item.gorsel_url);
      }
    });

    const sortedCats = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const tabs = [['all', this.allItems.length], ...sortedCats];
    const anyFallback = this.allItems.find((i) => i.gorsel_url)?.gorsel_url || './assets/images/brand/nova-pak-logo-clean.png';

    this.catTabsBar.innerHTML = tabs
      .map(([catName, count]) => {
        const isActive = catName === this.currentCategory;
        const label = catName === 'all' ? 'Tüm Promosyonlar' : this.escapeHtml(catName);
        const fallbackImg = catName === 'all' ? anyFallback : firstImages.get(catName) || anyFallback;
        const primaryImg = this.getCategoryImage(catName, fallbackImg);
        const safePrimary = this.escapeHtml(primaryImg);
        const safeFallback = this.escapeHtml(fallbackImg);
        const countLabel = `${this.intFormatter.format(count)} Ürün`;

        return `
          <button
            type="button"
            class="promo-cat-card ${isActive ? 'is-active' : ''}"
            data-promo-cat="${this.escapeHtml(catName)}"
            role="tab"
            aria-selected="${isActive}"
          >
            <div class="promo-cat-card__media">
              <img
                src="${safePrimary}"
                alt="${label}"
                class="promo-cat-card__img"
                loading="lazy"
                decoding="async"
                onerror="this.onerror=null;this.src='${safeFallback}';"
              />
              <span class="promo-cat-card__count">${countLabel}</span>
            </div>
            <div class="promo-cat-card__body">
              <span class="promo-cat-card__title">${label}</span>
              <span class="promo-cat-card__indicator" aria-hidden="true"></span>
            </div>
          </button>
        `;
      })
      .join('');

    this.catTabsBar.querySelectorAll('.promo-cat-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.getAttribute('data-promo-cat') || 'all';
        if (nextCat !== this.currentCategory) {
          this.currentCategory = nextCat;
          this.currentSubcategory = 'all';
        }
        this.syncUrl();
        this.updateActiveCategoryCard(btn);
        this.renderSubcategoryTabs();
        this.applyFiltersAndRender();
      });
    });

    this.updateCarouselEdges();

    if (this.currentCategory !== 'all') {
      const activeCard = this.catTabsBar.querySelector('.promo-cat-card.is-active');
      if (activeCard && typeof activeCard.scrollIntoView === 'function') {
        requestAnimationFrame(() => {
          activeCard.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
          this.updateCarouselEdges();
        });
      }
    }
  }

  updateActiveCategoryCard(clickedBtn) {
    if (!this.catTabsBar) return;
    this.catTabsBar.querySelectorAll('.promo-cat-card').forEach((card) => {
      const isMatch = (card.getAttribute('data-promo-cat') || 'all') === this.currentCategory;
      card.classList.toggle('is-active', isMatch);
      card.setAttribute('aria-selected', String(isMatch));
    });
    if (clickedBtn && typeof clickedBtn.scrollIntoView === 'function') {
      clickedBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  updateCarouselEdges() {
    if (!this.catTabsBar) return;
    const maxScroll = this.catTabsBar.scrollWidth - this.catTabsBar.clientWidth;
    const left = this.catTabsBar.scrollLeft;

    if (this.catCarousel) {
      this.catCarousel.classList.toggle('has-left-fade', left > 6);
      this.catCarousel.classList.toggle('no-right-fade', maxScroll - left <= 6);
    }
    if (this.catPrevBtn) {
      this.catPrevBtn.disabled = left <= 4;
    }
    if (this.catNextBtn) {
      this.catNextBtn.disabled = maxScroll - left <= 4;
    }
  }

  startEdgeScrollLoop() {
    if (!this.catTabsBar || this._edgeRafId) return;
    this.catTabsBar.classList.add('is-edge-scrolling');
    this._edgeLastTs = performance.now();

    const step = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this._edgeLastTs) / 1000));
      this._edgeLastTs = now;

      // Yumuşak ivmelenme, hızlı ve kontrollü duruş (kart seçimini zorlaştırmaz)
      const rate = this._edgeTargetVelocity === 0 ? 18 : 9;
      const smoothing = Math.min(1, dt * rate);
      this._edgeCurrentVelocity += (this._edgeTargetVelocity - this._edgeCurrentVelocity) * smoothing;

      const maxScroll = Math.max(0, this.catTabsBar.scrollWidth - this.catTabsBar.clientWidth);
      const prevLeft = this.catTabsBar.scrollLeft;

      if (Math.abs(this._edgeCurrentVelocity) > 12) {
        const nextLeft = Math.max(0, Math.min(maxScroll, prevLeft + this._edgeCurrentVelocity * dt));
        this.catTabsBar.scrollLeft = nextLeft;

        // Başa veya sona tam ulaşıldıysa döngüyü durdur
        if (
          (this._edgeCurrentVelocity < 0 && nextLeft <= 0.5) ||
          (this._edgeCurrentVelocity > 0 && nextLeft >= maxScroll - 0.5)
        ) {
          this.stopEdgeScroll(true);
          this.updateCarouselEdges();
          return;
        }

        this._edgeRafId = requestAnimationFrame(step);
      } else if (this._edgeTargetVelocity === 0) {
        this.stopEdgeScroll(true);
      } else {
        this._edgeRafId = requestAnimationFrame(step);
      }
    };

    this._edgeRafId = requestAnimationFrame(step);
  }

  stopEdgeScroll(immediate = false) {
    if (this._edgeRafId) {
      cancelAnimationFrame(this._edgeRafId);
      this._edgeRafId = null;
    }
    if (immediate) {
      this._edgeTargetVelocity = 0;
      this._edgeCurrentVelocity = 0;
    }
    if (this.catTabsBar) {
      this.catTabsBar.classList.remove('is-edge-scrolling');
    }
  }

  renderSubcategoryTabs() {
    if (!this.subcatTabsBar) return;

    if (this.currentCategory === 'all') {
      this.subcatTabsBar.style.display = 'none';
      this.subcatTabsBar.innerHTML = '';
      return;
    }

    const inMain = this.allItems.filter((item) => item.ana_kategori === this.currentCategory);
    const subCounts = new Map();
    inMain.forEach((item) => {
      if (item.alt_kategori) {
        subCounts.set(item.alt_kategori, (subCounts.get(item.alt_kategori) || 0) + 1);
      }
    });

    if (subCounts.size === 0) {
      this.subcatTabsBar.style.display = 'none';
      this.subcatTabsBar.innerHTML = '';
      return;
    }

    const sortedSubs = Array.from(subCounts.entries()).sort((a, b) => b[1] - a[1]);
    const tabs = [['all', inMain.length], ...sortedSubs];

    this.subcatTabsBar.style.display = 'flex';
    this.subcatTabsBar.innerHTML = `
      <span class="subcat-tabs-label">Alt Kategoriler:</span>
      ${tabs
        .map(([subName, count]) => {
          const isActive = subName === this.currentSubcategory ? 'is-active' : '';
          const label = subName === 'all' ? 'Tümü' : this.escapeHtml(subName);
          return `
            <button type="button" class="subcat-tab-pill ${isActive}" data-promo-sub="${this.escapeHtml(subName)}" aria-pressed="${subName === this.currentSubcategory}">
              <span>${label}</span>
              <span class="subcat-tab-count">${count}</span>
            </button>
          `;
        })
        .join('')}
    `;

    this.subcatTabsBar.querySelectorAll('.subcat-tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.currentSubcategory = btn.getAttribute('data-promo-sub') || 'all';
        this.syncUrl();
        this.renderSubcategoryTabs();
        this.applyFiltersAndRender();
      });
    });
  }

  renderActiveFilterBadges() {
    if (!this.activeFiltersBar) return;

    const badges = [];
    if (this.currentCategory !== 'all') {
      badges.push(`
        <span class="active-filter-badge">
          Kategori: <strong>${this.escapeHtml(this.currentCategory)}</strong>
          <button type="button" data-clear="cat" aria-label="Kategori filtresini kaldır">&times;</button>
        </span>
      `);
    }
    if (this.currentSubcategory !== 'all') {
      badges.push(`
        <span class="active-filter-badge">
          Alt Kategori: <strong>${this.escapeHtml(this.currentSubcategory)}</strong>
          <button type="button" data-clear="sub" aria-label="Alt kategori filtresini kaldır">&times;</button>
        </span>
      `);
    }
    const query = this.searchInput ? this.searchInput.value.trim() : '';
    if (query) {
      badges.push(`
        <span class="active-filter-badge">
          Arama: <strong>"${this.escapeHtml(query)}"</strong>
          <button type="button" data-clear="search" aria-label="Arama filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (badges.length === 0) {
      this.activeFiltersBar.style.display = 'none';
      this.activeFiltersBar.innerHTML = '';
      return;
    }

    this.activeFiltersBar.style.display = 'flex';
    this.activeFiltersBar.innerHTML = `
      <span class="active-filters-label">Aktif Filtreler:</span>
      ${badges.join('')}
      <button type="button" class="clear-all-filters-btn" id="promoClearAllBtn">Tümünü Temizle</button>
    `;

    this.activeFiltersBar.querySelectorAll('button[data-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-clear');
        if (type === 'cat') {
          this.currentCategory = 'all';
          this.currentSubcategory = 'all';
        } else if (type === 'sub') {
          this.currentSubcategory = 'all';
        } else if (type === 'search' && this.searchInput) {
          this.searchInput.value = '';
        }
        this.syncUrl();
        this.renderCategoryTabs();
        this.renderSubcategoryTabs();
        this.applyFiltersAndRender();
      });
    });

    const clearAll = document.getElementById('promoClearAllBtn');
    if (clearAll) {
      clearAll.addEventListener('click', () => this.resetFilters());
    }
  }

  applyFiltersAndRender() {
    const query = (this.searchInput ? this.searchInput.value : '').trim().toLocaleLowerCase('tr-TR');

    let list = this.allItems.filter((item) => {
      if (this.currentCategory !== 'all' && item.ana_kategori !== this.currentCategory) {
        return false;
      }
      if (this.currentSubcategory !== 'all' && item.alt_kategori !== this.currentSubcategory) {
        return false;
      }
      if (query) {
        const hay = `${item.urun_adi} ${item.kod} ${item.kategori} ${item.aciklama}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (this.currentSort === 'price-asc') {
      list = [...list].sort((a, b) => {
        const pa = a.fiyat > 0 ? a.fiyat : Number.POSITIVE_INFINITY;
        const pb = b.fiyat > 0 ? b.fiyat : Number.POSITIVE_INFINITY;
        return pa - pb;
      });
    } else if (this.currentSort === 'price-desc') {
      list = [...list].sort((a, b) => b.fiyat - a.fiyat);
    } else if (this.currentSort === 'stock-desc') {
      list = [...list].sort((a, b) => b.stok - a.stok);
    } else if (this.currentSort === 'name-asc') {
      list = [...list].sort((a, b) => a.urun_adi.localeCompare(b.urun_adi, 'tr-TR'));
    }

    this.filteredItems = list;
    this.renderedCount = 0;

    this.renderActiveFilterBadges();

    if (this.countText) {
      this.countText.textContent = `Toplam ${this.intFormatter.format(list.length)} stoklu ürün listeleniyor`;
    }

    if (!this.container) return;

    if (list.length === 0) {
      this.container.innerHTML = '';
      this.container.style.display = 'none';
      if (this.loadMoreWrap) this.loadMoreWrap.style.display = 'none';
      if (this.noResults) this.noResults.style.display = 'flex';
      return;
    }

    if (this.noResults) this.noResults.style.display = 'none';
    this.container.style.display = 'grid';
    this.container.innerHTML = '';
    this.appendNextBatch();
  }

  appendNextBatch() {
    if (!this.container) return;
    const total = this.filteredItems.length;
    const nextSlice = this.filteredItems.slice(
      this.renderedCount,
      this.renderedCount + this.options.pageSize
    );

    if (nextSlice.length > 0) {
      this.container.insertAdjacentHTML(
        'beforeend',
        nextSlice.map((item) => this.renderCard(item)).join('')
      );
      this.renderedCount += nextSlice.length;

      if (window.NOVA_PAK_API) {
        this.container.querySelectorAll('[data-promo-detail]:not([data-bound])').forEach((el) => {
          el.setAttribute('data-bound', '1');
          el.addEventListener('click', () => {
            const sku = el.getAttribute('data-promo-detail');
            const found = this.allItems.find((i) => i.sku === sku || i.id === sku);
            if (found && found.rawProduct) {
              window.NOVA_PAK_API.openProductDetailModal(found.rawProduct);
            }
          });
        });
      }
    }

    this.updateLoadMoreUI(total);
  }

  updateLoadMoreUI(total) {
    if (!this.loadMoreWrap) return;

    const remaining = total - this.renderedCount;
    const pct = total > 0 ? Math.min(100, Math.round((this.renderedCount / total) * 100)) : 100;

    if (this.loadMoreStatus) {
      this.loadMoreStatus.textContent = `${this.intFormatter.format(this.renderedCount)} / ${this.intFormatter.format(total)} ürün gösteriliyor`;
    }
    if (this.loadMoreFill) {
      this.loadMoreFill.style.width = `${pct}%`;
    }

    if (remaining > 0) {
      this.loadMoreWrap.style.display = 'flex';
      if (this.loadMoreBtn) {
        this.loadMoreBtn.style.display = 'inline-flex';
        const nextCount = Math.min(this.options.pageSize, remaining);
        this.loadMoreBtn.querySelector('span').textContent = `Daha Fazla Göster (+${nextCount} ürün • ${this.intFormatter.format(remaining)} kaldı)`;
      }
    } else if (total > this.options.pageSize) {
      this.loadMoreWrap.style.display = 'flex';
      if (this.loadMoreBtn) this.loadMoreBtn.style.display = 'none';
    } else {
      this.loadMoreWrap.style.display = 'none';
    }
  }

  renderCard(item) {
    const safeName = this.escapeHtml(item.urun_adi);
    const safeCode = this.escapeHtml(item.kod || 'PROMO');
    const safeMainCat = this.escapeHtml(item.ana_kategori);
    const safeSubCat = item.alt_kategori ? this.escapeHtml(item.alt_kategori) : '';
    const safeDesc = this.escapeHtml(item.aciklama || 'Kurumsal logolu özel baskılı promosyon ürünü.');
    const safeImg = this.escapeHtml(item.gorsel_url || '/assets/images/brand/nova-pak-logo-clean.png');

    const formattedPrice =
      item.fiyat > 0
        ? `${this.priceFormatter.format(item.fiyat)} ${this.escapeHtml(item.para_birimi)}`
        : 'Teklif Alınız';

    const priceHtml = window.NOVA_PAK_API && item.rawProduct
      ? window.NOVA_PAK_API.buildPriceHtml(item.rawProduct, { showKdv: true })
      : `<span class="product-order-val promotion-card__price">${formattedPrice}</span>`;

    const stockLabel =
      item.stok > 0
        ? `Stokta • ${this.intFormatter.format(item.stok)} Adet`
        : 'Stok Sorunuz / Tükendi';
    const stockBadgeClass = item.stok > 0 ? 'promotion-card__stock-tag' : 'np-stock-badge np-stock-badge--out';

    const waText = encodeURIComponent(
      `Merhaba Nova Pak, "${item.urun_adi}" (Kod: ${item.kod || item.id}, Fiyat: ${formattedPrice}) promosyon ürünü hakkında baskı ve sipariş teklifi almak istiyorum.`
    );
    const waLink = `https://wa.me/${this.options.whatsappNumber}?text=${waText}`;

    return `
      <article class="product-card promotion-card overflow-hidden">
        <div class="product-card__media promotion-card__media np-card-clickable overflow-hidden" data-promo-detail="${this.escapeHtml(item.sku || item.id)}">
          <img
            src="${safeImg}"
            alt="${safeName}"
            class="product-card__img promotion-card__img"
            loading="lazy"
            decoding="async"
            onerror="this.onerror=null;this.src='/assets/images/brand/nova-pak-logo-clean.png';"
          />
          <div class="product-card__badges">
            <span class="product-card__sku">${safeCode}</span>
            <span class="product-card__tag ${stockBadgeClass}">${stockLabel}</span>
          </div>
        </div>

        <div class="product-card__body">
          <div class="product-card__meta">
            <span class="product-cat-tag">${safeMainCat}</span>
            ${safeSubCat ? `<span class="product-sector-tag">${safeSubCat}</span>` : ''}
          </div>

          <h2 class="product-card__title np-card-clickable" data-promo-detail="${this.escapeHtml(item.sku || item.id)}">${safeName}</h2>

          <p class="product-card__desc promotion-card__desc" title="${safeDesc}">
            ${safeDesc}
          </p>

          <div class="product-card__footer">
            <div class="product-order-info">
              ${priceHtml}
            </div>

            <a href="${waLink}" target="_blank" rel="noopener" class="product-wa-btn" aria-label="${safeName} için WhatsApp teklifi al">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <span>Teklif Al</span>
            </a>
          </div>
        </div>
      </article>
    `;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.PromotionManager = new PromotionCatalogManager();
  window.PromotionManager.init();
});
