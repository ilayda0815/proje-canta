/**
 * NOVA PAK — TEK KULLANIMLI ÇANTA İMALATI
 * Cloudflare D1 Public API Kategori & Çoklu Sektörel Filtreleme Motoru (kategori.html)
 *
 * - /api/categories üzerinden yalnızca aktif ve içinde aktif ürün bulunan kategorileri gösterir
 * - /api/sectors üzerinden yalnızca aktif sektörleri listeler
 * - /api/products üzerinden aktif ürünleri çeker; fiyat/iskonto (final_price) ve stok rozetlerini gösterir
 */

document.addEventListener('DOMContentLoaded', async () => {
  const api = window.NOVA_PAK_API;
  if (!api) return;

  const breadcrumbCurrent = document.getElementById('breadcrumbCurrent');
  const catHeroTitle = document.getElementById('catHeroTitle');
  const catHeroDesc = document.getElementById('catHeroDesc');
  const catHeroTag = document.getElementById('catHeroTag');
  const catTabsBar = document.getElementById('catTabsBar');
  const subcatTabsBar = document.getElementById('subcatTabsBar');
  const sectorDropdown = document.getElementById('sectorDropdown');
  const sectorDropdownBtn = document.getElementById('sectorDropdownBtn');
  const sectorDropdownLabel = document.getElementById('sectorDropdownLabel');
  const sectorDropdownMenu = document.getElementById('sectorDropdownMenu');
  const searchInput = document.getElementById('productSearchInput');
  const catalogCount = document.getElementById('catalogCount');
  const productsGrid = document.getElementById('productsGrid');
  const emptyStateCard = document.getElementById('emptyStateCard');
  const activeFiltersBar = document.getElementById('activeFiltersBar');

  let categories = [];
  let sectors = [];
  let products = [];

  let currentCategory = 'all';
  let currentSubcategory = 'all';
  let currentSector = 'all';

  const defaultMeta = {
    title: 'Tüm Ürün Koleksiyonu',
    tag: 'NOVA PAK İMALAT KATALOĞU',
    desc: 'Tela çanta, ham bez, laminasyon, dikişli çanta ve karton bardak modellerimizle tüm sektörlere özel kurumsal baskılı üretim.',
  };

  const getCategoryObj = (slug) => categories.find((c) => c.slug === slug);
  const getSectorObj = (slug) => sectors.find((s) => s.slug === slug);

  const getProductSublabel = (p) => {
    const raw = String(p.specs || '').trim();
    if (!raw) return '';
    return raw.split('|')[0].trim();
  };

  const getUrlParams = () => {
    const params = new URLSearchParams(window.location.search);
    const rawCat = params.get('cat') || 'all';
    const rawSub = params.get('sub') || 'all';
    const rawSector = params.get('sector') || 'all';

    const validCat = rawCat === 'all' || getCategoryObj(rawCat) ? rawCat : 'all';
    const validSector = rawSector === 'all' || getSectorObj(rawSector) ? rawSector : 'all';
    return { cat: validCat, sub: rawSub, sector: validSector };
  };

  const syncUrl = () => {
    if (!(window.history && window.history.replaceState)) return;
    const url = new URL(window.location);
    if (currentCategory && currentCategory !== 'all') url.searchParams.set('cat', currentCategory);
    else url.searchParams.delete('cat');

    if (currentSubcategory && currentSubcategory !== 'all') url.searchParams.set('sub', currentSubcategory);
    else url.searchParams.delete('sub');

    if (currentSector && currentSector !== 'all') url.searchParams.set('sector', currentSector);
    else url.searchParams.delete('sector');

    window.history.replaceState({}, '', url);
  };

  const updateHero = () => {
    const catObj = getCategoryObj(currentCategory);
    let title = catObj ? catObj.name : defaultMeta.title;
    if (currentSubcategory !== 'all') {
      title = `${title} — ${currentSubcategory}`;
    }

    const secObj = getSectorObj(currentSector);
    const sectorLabel = secObj ? ` • ${secObj.name}` : '';
    const tag = catObj ? `${catObj.name.toLocaleUpperCase('tr-TR')} KOLEKSİYONU` : defaultMeta.tag;
    const desc = catObj
      ? `${catObj.name} kategorisindeki markanıza özel baskılı, kaliteli ve doğa dostu üretim seçeneklerimiz.`
      : defaultMeta.desc;

    if (catHeroTitle) catHeroTitle.textContent = `${title}${sectorLabel}`;
    if (catHeroTag) catHeroTag.textContent = tag;
    if (catHeroDesc) catHeroDesc.textContent = desc;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = title;
    document.title = `${title}${sectorLabel} | Nova Pak Çanta & Promosyon`;
  };

  const hasSector = (p, secSlug) =>
    Array.isArray(p.sectors) && p.sectors.some((s) => s.slug === secSlug);

  const countProducts = (catSlug, subLabel = 'all') => {
    return products.filter((p) => {
      if (catSlug !== 'all' && p.category_slug !== catSlug) return false;
      if (subLabel !== 'all' && getProductSublabel(p) !== subLabel) return false;
      if (currentSector !== 'all' && !hasSector(p, currentSector)) return false;
      return true;
    }).length;
  };

  const closeSectorDropdown = () => {
    if (!sectorDropdown) return;
    sectorDropdown.classList.remove('is-open');
    if (sectorDropdownBtn) sectorDropdownBtn.setAttribute('aria-expanded', 'false');
  };

  const toggleSectorDropdown = () => {
    if (!sectorDropdown) return;
    const willOpen = !sectorDropdown.classList.contains('is-open');
    sectorDropdown.classList.toggle('is-open', willOpen);
    if (sectorDropdownBtn) sectorDropdownBtn.setAttribute('aria-expanded', String(willOpen));
  };

  const renderSectorDropdown = () => {
    if (!sectorDropdownMenu || !sectorDropdownLabel) return;
    const secObj = getSectorObj(currentSector);
    sectorDropdownLabel.textContent =
      currentSector === 'all' || !secObj
        ? 'Sektörel Filtre: Tüm Sektörler'
        : `Sektör: ${secObj.name}`;

    if (sectorDropdownBtn) {
      sectorDropdownBtn.classList.toggle('has-selection', currentSector !== 'all');
    }

    const options = [
      { slug: 'all', name: 'Tüm Sektörler', count: products.length },
      ...sectors.map((s) => ({
        slug: s.slug,
        name: s.name,
        count: products.filter((p) => hasSector(p, s.slug)).length,
      })),
    ];

    sectorDropdownMenu.innerHTML = `
      <div class="sector-dropdown__head">Sektöre Göre Filtrele</div>
      <div class="sector-dropdown__list">
        ${options
          .map((opt) => {
            const isSelected = opt.slug === currentSector;
            return `
              <button
                type="button"
                class="sector-dropdown__option ${isSelected ? 'is-selected' : ''}"
                data-sector-id="${api.esc(opt.slug)}"
                role="option"
                aria-selected="${isSelected}"
              >
                <span class="sector-dropdown__bullet"></span>
                <span class="sector-dropdown__text">${api.esc(opt.name)}</span>
                <span class="sector-dropdown__count">${opt.count}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;

    sectorDropdownMenu.querySelectorAll('.sector-dropdown__option').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSector = btn.getAttribute('data-sector-id') || 'all';
        closeSectorDropdown();
        refreshAll();
      });
    });
  };

  if (sectorDropdownBtn && sectorDropdown) {
    sectorDropdownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSectorDropdown();
    });
    document.addEventListener('click', (e) => {
      if (!sectorDropdown.contains(e.target)) closeSectorDropdown();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSectorDropdown();
    });
  }

  const renderCategoryTabs = () => {
    if (!catTabsBar) return;

    const tabs = [
      { slug: 'all', name: 'Tüm Kategoriler' },
      ...categories.map((c) => ({ slug: c.slug, name: c.name })),
    ];

    catTabsBar.innerHTML = tabs
      .map((tab) => {
        const isActive = tab.slug === currentCategory ? 'is-active' : '';
        const count = countProducts(tab.slug);
        return `
          <button type="button" class="cat-tab-pill ${isActive}" data-cat-id="${api.esc(tab.slug)}" role="tab" aria-selected="${tab.slug === currentCategory}">
            <span>${api.esc(tab.name)}</span>
            <span class="cat-tab-count">${count}</span>
          </button>
        `;
      })
      .join('');

    catTabsBar.querySelectorAll('.cat-tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.getAttribute('data-cat-id') || 'all';
        if (nextCat !== currentCategory) {
          currentCategory = nextCat;
          currentSubcategory = 'all';
        }
        refreshAll();
      });
    });
  };

  const renderSubcategoryTabs = () => {
    if (!subcatTabsBar) return;
    if (currentCategory === 'all') {
      subcatTabsBar.style.display = 'none';
      subcatTabsBar.innerHTML = '';
      return;
    }

    const subMap = new Map();
    products.forEach((p) => {
      if (p.category_slug !== currentCategory) return;
      if (currentSector !== 'all' && !hasSector(p, currentSector)) return;
      const lbl = getProductSublabel(p);
      if (lbl && lbl !== p.category_name) {
        subMap.set(lbl, (subMap.get(lbl) || 0) + 1);
      }
    });

    const subs = Array.from(subMap.entries());
    if (subs.length <= 1) {
      subcatTabsBar.style.display = 'none';
      subcatTabsBar.innerHTML = '';
      currentSubcategory = 'all';
      return;
    }

    if (currentSubcategory !== 'all' && !subMap.has(currentSubcategory)) {
      currentSubcategory = 'all';
    }

    const totalInCat = countProducts(currentCategory, 'all');
    subcatTabsBar.style.display = 'flex';
    subcatTabsBar.innerHTML = `
      <span class="subcat-tabs-label">Özellik / Model:</span>
      <button type="button" class="subcat-tab-pill ${currentSubcategory === 'all' ? 'is-active' : ''}" data-sub-id="all">
        <span>Tümü</span>
        <span class="subcat-tab-count">${totalInCat}</span>
      </button>
      ${subs
        .map(
          ([lbl, cnt]) => `
            <button type="button" class="subcat-tab-pill ${lbl === currentSubcategory ? 'is-active' : ''}" data-sub-id="${api.esc(lbl)}">
              <span>${api.esc(lbl)}</span>
              <span class="subcat-tab-count">${cnt}</span>
            </button>
          `
        )
        .join('')}
    `;

    subcatTabsBar.querySelectorAll('.subcat-tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSubcategory = btn.getAttribute('data-sub-id') || 'all';
        refreshAll();
      });
    });
  };

  const resetAllFilters = () => {
    currentCategory = 'all';
    currentSubcategory = 'all';
    currentSector = 'all';
    if (searchInput) searchInput.value = '';
    refreshAll();
  };

  const renderActiveFilterBadges = () => {
    if (!activeFiltersBar) return;
    const badges = [];

    if (currentCategory !== 'all') {
      const catObj = getCategoryObj(currentCategory);
      badges.push(`
        <span class="active-filter-badge">
          Kategori: <strong>${api.esc(catObj ? catObj.name : currentCategory)}</strong>
          <button type="button" data-clear="cat" aria-label="Kategori filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (currentSubcategory !== 'all') {
      badges.push(`
        <span class="active-filter-badge">
          Model: <strong>${api.esc(currentSubcategory)}</strong>
          <button type="button" data-clear="sub" aria-label="Model filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (currentSector !== 'all') {
      const secObj = getSectorObj(currentSector);
      badges.push(`
        <span class="active-filter-badge">
          Sektör: <strong>${api.esc(secObj ? secObj.name : currentSector)}</strong>
          <button type="button" data-clear="sector" aria-label="Sektör filtresini kaldır">&times;</button>
        </span>
      `);
    }

    const query = searchInput ? searchInput.value.trim() : '';
    if (query) {
      badges.push(`
        <span class="active-filter-badge">
          Arama: <strong>"${api.esc(query)}"</strong>
          <button type="button" data-clear="search" aria-label="Arama filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (badges.length > 0) {
      activeFiltersBar.style.display = 'flex';
      activeFiltersBar.innerHTML = `
        <span class="active-filters-label">Aktif Filtreler:</span>
        ${badges.join('')}
        <button type="button" class="clear-all-filters-btn" id="clearAllFiltersBtn">Tümünü Temizle</button>
      `;

      activeFiltersBar.querySelectorAll('button[data-clear]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const type = btn.getAttribute('data-clear');
          if (type === 'cat') {
            currentCategory = 'all';
            currentSubcategory = 'all';
          }
          if (type === 'sub') currentSubcategory = 'all';
          if (type === 'sector') currentSector = 'all';
          if (type === 'search' && searchInput) searchInput.value = '';
          refreshAll();
        });
      });

      const clearAllBtn = document.getElementById('clearAllFiltersBtn');
      if (clearAllBtn) clearAllBtn.addEventListener('click', resetAllFilters);
    } else {
      activeFiltersBar.style.display = 'none';
      activeFiltersBar.innerHTML = '';
    }
  };

  const createProductCard = (item) => {
    const catName = item.category_name || item.category_slug || 'Özel Üretim';
    const subLabel = getProductSublabel(item) || catName;
    const imgUrl = api.resolveAssetUrl(item.image_url) || '/assets/images/brand/nova-pak-logo-clean.png';
    const waLink = api.buildWhatsAppQuoteUrl(item);

    const sectorsHTML = (item.sectors || [])
      .map((s) => `<span class="product-sector-tag">${api.esc(s.name)}</span>`)
      .join('');

    return `
      <article class="product-card overflow-hidden" data-category="${api.esc(item.category_slug || '')}" data-product-id="${item.id}">
        <div class="product-card__media np-card-clickable overflow-hidden" data-open-detail="${item.id}">
          <img src="${api.esc(imgUrl)}" alt="${api.esc(item.name)}" class="product-card__img w-full h-full object-cover" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='/assets/images/brand/nova-pak-logo-clean.png';" />
          <div class="product-card__badges">
            <span class="product-card__sku">${api.esc(item.sku)}</span>
            <span class="product-card__tag">${api.esc(subLabel)}</span>
          </div>
        </div>

        <div class="product-card__body">
          <div class="product-card__meta">
            <span class="product-cat-tag">${api.esc(catName)}</span>
            ${api.buildStockBadgeHtml(item)}
            ${sectorsHTML}
          </div>

          <h2 class="product-card__title np-card-clickable" data-open-detail="${item.id}">${api.esc(item.name)}</h2>

          <p class="product-card__desc">${api.esc(item.description || 'Markanıza özel baskı ve ölçü seçenekleriyle kurumsal üretim.')}</p>

          <div class="product-card__footer">
            <div class="product-order-info">
              ${api.buildPriceHtml(item)}
            </div>

            <a href="${api.esc(waLink)}" target="_blank" rel="noopener" class="product-wa-btn" aria-label="${api.esc(item.name)} için WhatsApp teklifi al">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <span>Teklif Al</span>
            </a>
          </div>
        </div>
      </article>
    `;
  };

  const renderProducts = () => {
    if (!productsGrid) return;
    const query = (searchInput ? searchInput.value : '').trim().toLocaleLowerCase('tr-TR');

    let list = [...products];
    if (currentCategory !== 'all') {
      list = list.filter((p) => p.category_slug === currentCategory);
    }
    if (currentSubcategory !== 'all') {
      list = list.filter((p) => getProductSublabel(p) === currentSubcategory);
    }
    if (currentSector !== 'all') {
      list = list.filter((p) => hasSector(p, currentSector));
    }
    if (query) {
      list = list.filter((p) => {
        const hay = `${p.name} ${p.sku} ${p.description} ${p.specs} ${p.category_name} ${(p.sectors || []).map((s) => s.name).join(' ')}`.toLocaleLowerCase('tr-TR');
        return hay.includes(query);
      });
    }

    if (catalogCount) {
      catalogCount.textContent = `Toplam ${list.length} ürün listeleniyor`;
    }

    renderActiveFilterBadges();

    if (list.length === 0) {
      productsGrid.style.display = 'none';
      if (emptyStateCard) {
        emptyStateCard.style.display = 'flex';
        const resetBtn = emptyStateCard.querySelector('#emptyStateResetBtn');
        if (resetBtn) resetBtn.onclick = resetAllFilters;
      }
    } else {
      productsGrid.style.display = 'grid';
      if (emptyStateCard) emptyStateCard.style.display = 'none';
      productsGrid.innerHTML = list.map(createProductCard).join('');

      productsGrid.querySelectorAll('[data-open-detail]').forEach((el) => {
        el.addEventListener('click', () => {
          const pid = Number(el.getAttribute('data-open-detail'));
          const found = products.find((x) => x.id === pid);
          if (found) api.openProductDetailModal(found);
        });
      });
    }
  };

  const refreshAll = () => {
    renderSectorDropdown();
    renderCategoryTabs();
    renderSubcategoryTabs();
    updateHero();
    syncUrl();
    renderProducts();
  };

  if (searchInput) {
    let timeoutId;
    searchInput.addEventListener('input', () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(renderProducts, 200);
    });
  }

  // D1 Public API'den canlı verileri yükle
  const [allCats, allSectors, prodRes] = await Promise.all([
    api.fetchCategories(),
    api.fetchSectors(),
    api.fetchProducts({ source: 'manual', limit: 500 }),
  ]);

  categories = allCats.filter((c) => Number(c.manual_count ?? 0) > 0);
  sectors = allSectors;
  products = prodRes.products || [];

  const initial = getUrlParams();
  currentCategory = initial.cat;
  currentSubcategory = initial.sub;
  currentSector = initial.sector;

  refreshAll();

  window.addEventListener('novapak:settings-loaded', renderProducts);
});
