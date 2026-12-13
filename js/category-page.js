/**
 * NOVA PAK — TEK KULLANIMLI ÇANTA İMALATI
 * Kategori, Alt Kategori & Çoklu Sektörel Filtreleme Motoru (kategori.html)
 *
 * Özellikler:
 * - 5 Ana Kategori (Karton Bardak en sonda): Tela Çanta, Ham Bez, Laminasyon, Dikişli Çanta, Karton Bardak
 * - Dinamik Alt Kategori Filtresi (seçili kategoriye göre açılır)
 * - Hafif Şeffaf (Frosted Glass) Özel Sektör Açılır Menüsü (10 Sektör, Çoklu Sektör Desteği)
 * - Yalnızca etiketler(1).csv verileri ve marka bazlı başlıklar (uydurma teknik/min sipariş bilgisi yok)
 */

document.addEventListener('DOMContentLoaded', () => {
  const catalog = window.NOVA_PAK_CATALOG;
  if (!catalog || !Array.isArray(catalog.products)) return;

  // DOM Elemanları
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

  // Yardımcı Lookuplar
  const getCategoryObj = (catId) => catalog.categories.find((c) => c.id === catId);
  const getSubcategoryObj = (catId, subId) => {
    const cat = getCategoryObj(catId);
    if (!cat || !Array.isArray(cat.subcategories)) return null;
    return cat.subcategories.find((s) => s.id === subId) || null;
  };
  const getSectorTitle = (secId) => {
    const found = catalog.sectors.find((s) => s.id === secId);
    return found ? found.title : secId;
  };

  // URL Parametrelerinden başlangıç durumunu al ve doğrula
  const getUrlParams = () => {
    const params = new URLSearchParams(window.location.search);
    const rawCat = params.get('cat') || 'all';
    const rawSub = params.get('sub') || 'all';
    const rawSector = params.get('sector') || 'all';

    const validCat = rawCat === 'all' || getCategoryObj(rawCat) ? rawCat : 'all';
    const validSub =
      validCat !== 'all' && rawSub !== 'all' && getSubcategoryObj(validCat, rawSub)
        ? rawSub
        : 'all';
    const validSector =
      rawSector === 'all' || catalog.sectors.some((s) => s.id === rawSector)
        ? rawSector
        : 'all';

    return { cat: validCat, sub: validSub, sector: validSector };
  };

  const initialParams = getUrlParams();
  let currentCategory = initialParams.cat;
  let currentSubcategory = initialParams.sub;
  let currentSector = initialParams.sector;

  const defaultMeta = {
    title: 'Tüm Ürün Koleksiyonu',
    tag: 'NOVA PAK İMALAT KATALOĞU',
    desc: 'Tela çanta, ham bez, laminasyon, dikişli çanta ve karton bardak modellerimizle tüm sektörlere özel kurumsal baskılı üretim.'
  };

  // URL'i güncelle (Sayfa yenilenmeden)
  const syncUrl = () => {
    if (window.history && window.history.replaceState) {
      const url = new URL(window.location);

      if (currentCategory && currentCategory !== 'all') {
        url.searchParams.set('cat', currentCategory);
      } else {
        url.searchParams.delete('cat');
      }

      if (currentSubcategory && currentSubcategory !== 'all') {
        url.searchParams.set('sub', currentSubcategory);
      } else {
        url.searchParams.delete('sub');
      }

      if (currentSector && currentSector !== 'all') {
        url.searchParams.set('sector', currentSector);
      } else {
        url.searchParams.delete('sector');
      }

      window.history.replaceState({}, '', url);
    }
  };

  // Başlık ve Hero Alanını Güncelle
  const updateHero = () => {
    const catObj = getCategoryObj(currentCategory);
    const subObj = getSubcategoryObj(currentCategory, currentSubcategory);

    let title = catObj ? catObj.title : defaultMeta.title;
    if (subObj) {
      title = `${catObj.title} — ${subObj.title}`;
    }

    const sectorLabel = currentSector !== 'all' ? ` • ${getSectorTitle(currentSector)}` : '';
    const tag = catObj ? catObj.tag || defaultMeta.tag : defaultMeta.tag;
    const desc = catObj ? catObj.heroDesc || catObj.shortDesc : defaultMeta.desc;

    if (catHeroTitle) catHeroTitle.textContent = `${title}${sectorLabel}`;
    if (catHeroTag) catHeroTag.textContent = tag;
    if (catHeroDesc) catHeroDesc.textContent = desc;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = title;

    document.title = `${title}${sectorLabel} | Nova Pak Çanta & Promosyon`;
  };

  // Mevcut sektör filtresine göre ürün sayısı hesapla
  const countProducts = (catId, subId = 'all') => {
    return catalog.products.filter((p) => {
      if (catId !== 'all' && p.category !== catId) return false;
      if (subId !== 'all' && p.subcategory !== subId) return false;
      if (currentSector !== 'all' && !(Array.isArray(p.sectors) && p.sectors.includes(currentSector))) {
        return false;
      }
      return true;
    }).length;
  };

  // Özel Şeffaf Sektör Açılır Menüsünü Aç / Kapat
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

  // Özel Sektör Dropdown İçeriğini ve Seçili Metnini Güncelle
  const renderSectorDropdown = () => {
    if (!sectorDropdownMenu || !sectorDropdownLabel) return;

    sectorDropdownLabel.textContent =
      currentSector === 'all'
        ? 'Sektörel Filtre: Tüm Sektörler'
        : `Sektör: ${getSectorTitle(currentSector)}`;

    if (sectorDropdownBtn) {
      sectorDropdownBtn.classList.toggle('has-selection', currentSector !== 'all');
    }

    const totalAll = catalog.products.length;
    const options = [
      { id: 'all', title: 'Tüm Sektörler', count: totalAll },
      ...catalog.sectors.map((s) => ({
        id: s.id,
        title: s.title,
        count: catalog.products.filter(
          (p) => Array.isArray(p.sectors) && p.sectors.includes(s.id)
        ).length
      }))
    ];

    sectorDropdownMenu.innerHTML = `
      <div class="sector-dropdown__head">Sektöre Göre Filtrele</div>
      <div class="sector-dropdown__list">
        ${options
          .map((opt) => {
            const isSelected = opt.id === currentSector;
            return `
              <button
                type="button"
                class="sector-dropdown__option ${isSelected ? 'is-selected' : ''}"
                data-sector-id="${opt.id}"
                role="option"
                aria-selected="${isSelected}"
              >
                <span class="sector-dropdown__bullet"></span>
                <span class="sector-dropdown__text">${opt.title}</span>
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
        renderSectorDropdown();
        renderCategoryTabs();
        renderSubcategoryTabs();
        updateHero();
        syncUrl();
        renderProducts();
      });
    });
  };

  if (sectorDropdownBtn && sectorDropdown) {
    sectorDropdownBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSectorDropdown();
    });

    document.addEventListener('click', (e) => {
      if (!sectorDropdown.contains(e.target)) {
        closeSectorDropdown();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSectorDropdown();
      }
    });
  }

  // Ana Kategori Sekmelerini Render Et
  const renderCategoryTabs = () => {
    if (!catTabsBar) return;

    const allTabs = [
      { id: 'all', title: 'Tüm Kategoriler' },
      ...catalog.categories
    ];

    catTabsBar.innerHTML = allTabs
      .map((tab) => {
        const isActive = tab.id === currentCategory ? 'is-active' : '';
        const count = countProducts(tab.id);
        return `
          <button type="button" class="cat-tab-pill ${isActive}" data-cat-id="${tab.id}" role="tab" aria-selected="${tab.id === currentCategory}">
            <span>${tab.title}</span>
            <span class="cat-tab-count">${count}</span>
          </button>
        `;
      })
      .join('');

    catTabsBar.querySelectorAll('.cat-tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.getAttribute('data-cat-id');
        if (nextCat !== currentCategory) {
          currentCategory = nextCat;
          currentSubcategory = 'all';
        }
        renderCategoryTabs();
        renderSubcategoryTabs();
        updateHero();
        syncUrl();
        renderProducts();
      });
    });
  };

  // Alt Kategori Sekmelerini Render Et (Seçili ana kategoride alt kategori varsa görünür)
  const renderSubcategoryTabs = () => {
    if (!subcatTabsBar) return;

    const catObj = getCategoryObj(currentCategory);
    if (!catObj || !Array.isArray(catObj.subcategories) || catObj.subcategories.length === 0) {
      subcatTabsBar.style.display = 'none';
      subcatTabsBar.innerHTML = '';
      return;
    }

    const totalInCat = countProducts(currentCategory, 'all');
    const subTabs = [
      { id: 'all', title: 'Tümü', count: totalInCat },
      ...catObj.subcategories.map((sub) => ({
        id: sub.id,
        title: sub.title,
        count: countProducts(currentCategory, sub.id)
      }))
    ];

    subcatTabsBar.style.display = 'flex';
    subcatTabsBar.innerHTML = `
      <span class="subcat-tabs-label">Alt Kategoriler:</span>
      ${subTabs
        .map((sub) => {
          const isActive = sub.id === currentSubcategory ? 'is-active' : '';
          return `
            <button type="button" class="subcat-tab-pill ${isActive}" data-sub-id="${sub.id}" aria-pressed="${sub.id === currentSubcategory}">
              <span>${sub.title}</span>
              <span class="subcat-tab-count">${sub.count}</span>
            </button>
          `;
        })
        .join('')}
    `;

    subcatTabsBar.querySelectorAll('.subcat-tab-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSubcategory = btn.getAttribute('data-sub-id');
        renderSubcategoryTabs();
        updateHero();
        syncUrl();
        renderProducts();
      });
    });
  };

  // Aktif Filtre Rozetlerini Render Et
  const renderActiveFilterBadges = () => {
    if (!activeFiltersBar) return;

    const badges = [];

    if (currentCategory !== 'all') {
      const catObj = getCategoryObj(currentCategory);
      const catName = catObj ? catObj.title : currentCategory;
      badges.push(`
        <span class="active-filter-badge">
          Kategori: <strong>${catName}</strong>
          <button type="button" data-clear="cat" aria-label="Kategori filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (currentSubcategory !== 'all') {
      const subObj = getSubcategoryObj(currentCategory, currentSubcategory);
      const subName = subObj ? subObj.title : currentSubcategory;
      badges.push(`
        <span class="active-filter-badge">
          Alt Kategori: <strong>${subName}</strong>
          <button type="button" data-clear="sub" aria-label="Alt kategori filtresini kaldır">&times;</button>
        </span>
      `);
    }

    if (currentSector !== 'all') {
      const secName = getSectorTitle(currentSector);
      badges.push(`
        <span class="active-filter-badge">
          Sektör: <strong>${secName}</strong>
          <button type="button" data-clear="sector" aria-label="Sektör filtresini kaldır">&times;</button>
        </span>
      `);
    }

    const query = searchInput ? searchInput.value.trim() : '';
    if (query) {
      badges.push(`
        <span class="active-filter-badge">
          Arama: <strong>"${query}"</strong>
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
          if (type === 'sub') {
            currentSubcategory = 'all';
          }
          if (type === 'sector') {
            currentSector = 'all';
          }
          if (type === 'search') {
            if (searchInput) searchInput.value = '';
          }
          renderSectorDropdown();
          renderCategoryTabs();
          renderSubcategoryTabs();
          updateHero();
          syncUrl();
          renderProducts();
        });
      });

      const clearAllBtn = document.getElementById('clearAllFiltersBtn');
      if (clearAllBtn) {
        clearAllBtn.addEventListener('click', resetAllFilters);
      }
    } else {
      activeFiltersBar.style.display = 'none';
      activeFiltersBar.innerHTML = '';
    }
  };

  // Tüm Filtreleri Sıfırla
  const resetAllFilters = () => {
    currentCategory = 'all';
    currentSubcategory = 'all';
    currentSector = 'all';
    if (searchInput) searchInput.value = '';
    renderSectorDropdown();
    renderCategoryTabs();
    renderSubcategoryTabs();
    updateHero();
    syncUrl();
    renderProducts();
  };

  // Ürün Kartı HTML'i (Yalnızca CSV etiketleri, marka başlığı ve genel açıklama)
  const createProductCard = (item) => {
    const catObj = getCategoryObj(item.category);
    const catName = catObj ? catObj.title : item.category;
    const subLabel = item.subcategoryTitle ? ` / ${item.subcategoryTitle}` : '';

    const waText = encodeURIComponent(
      `Merhaba Nova Pak, "${item.name}" (${catName}${subLabel}, Kod: ${item.id}) hakkında fiyat teklifi almak istiyorum.`
    );
    const waLink = `https://wa.me/${catalog.company.whatsapp}?text=${waText}`;

    const itemSectors = Array.isArray(item.sectors) ? item.sectors : [];
    const sectorsHTML = itemSectors
      .map((secId) => `<span class="product-sector-tag">${getSectorTitle(secId)}</span>`)
      .join('');

    return `
      <article class="product-card overflow-hidden" data-category="${item.category}" data-subcategory="${item.subcategory || ''}">
        <div class="product-card__media overflow-hidden">
          <img src="${item.image}" alt="${item.name}" class="product-card__img w-full h-full object-cover" loading="lazy" decoding="async" />
          <div class="product-card__badges">
            <span class="product-card__sku">${item.id}</span>
            <span class="product-card__tag">${item.badge}</span>
          </div>
        </div>

        <div class="product-card__body">
          <div class="product-card__meta">
            <span class="product-cat-tag">${catName}</span>
            ${sectorsHTML}
          </div>

          <h2 class="product-card__title">${item.name}</h2>

          <p class="product-card__desc">${item.description}</p>

          <div class="product-card__footer">
            <div class="product-order-info">
              <span class="product-order-label">Kurumsal Üretim</span>
              <span class="product-order-val">Özel Logo Baskı</span>
            </div>

            <a href="${waLink}" target="_blank" rel="noopener" class="product-wa-btn" aria-label="${item.name} için WhatsApp teklifi al">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <span>Fiyat Teklifi Al</span>
            </a>
          </div>
        </div>
      </article>
    `;
  };

  // Ürünleri Filtrele ve Ekrana Çiz
  const renderProducts = () => {
    if (!productsGrid) return;

    const query = (searchInput ? searchInput.value : '').trim().toLocaleLowerCase('tr-TR');

    let list = [...catalog.products];

    // 1. Ana Kategori Filtresi
    if (currentCategory && currentCategory !== 'all') {
      list = list.filter((p) => p.category === currentCategory);
    }

    // 2. Alt Kategori Filtresi
    if (currentSubcategory && currentSubcategory !== 'all') {
      list = list.filter((p) => p.subcategory === currentSubcategory);
    }

    // 3. Çoklu Sektör Filtresi
    if (currentSector && currentSector !== 'all') {
      list = list.filter((p) => Array.isArray(p.sectors) && p.sectors.includes(currentSector));
    }

    // 4. Canlı Arama Filtresi
    if (query) {
      list = list.filter((p) => {
        const catObj = getCategoryObj(p.category);
        const catTitle = catObj ? catObj.title.toLocaleLowerCase('tr-TR') : '';
        const subTitle = (p.subcategoryTitle || '').toLocaleLowerCase('tr-TR');
        const inName = p.name.toLocaleLowerCase('tr-TR').includes(query);
        const inId = p.id.toLocaleLowerCase('tr-TR').includes(query);
        const inDesc = (p.description || '').toLocaleLowerCase('tr-TR').includes(query);
        const inSectors = (p.sectors || []).some((secId) =>
          getSectorTitle(secId).toLocaleLowerCase('tr-TR').includes(query)
        );
        return (
          inName ||
          inId ||
          inDesc ||
          inSectors ||
          catTitle.includes(query) ||
          subTitle.includes(query)
        );
      });
    }

    // Sayaç Metni
    if (catalogCount) {
      catalogCount.textContent = `Toplam ${list.length} ürün listeleniyor`;
    }

    renderActiveFilterBadges();

    // BOŞ DURUM (EMPTY STATE) KONTROLÜ
    if (list.length === 0) {
      productsGrid.style.display = 'none';
      if (emptyStateCard) {
        emptyStateCard.style.display = 'flex';
        const resetBtn = emptyStateCard.querySelector('#emptyStateResetBtn');
        if (resetBtn) {
          resetBtn.onclick = resetAllFilters;
        }
      }
    } else {
      productsGrid.style.display = 'grid';
      if (emptyStateCard) {
        emptyStateCard.style.display = 'none';
      }
      productsGrid.innerHTML = list.map((item) => createProductCard(item)).join('');
    }
  };

  // Canlı Arama Dinleyicisi (Debounce ile)
  if (searchInput) {
    let timeoutId;
    searchInput.addEventListener('input', () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        renderProducts();
      }, 200);
    });
  }

  // İlk Başlatma
  const refreshCatalogView = () => {
    renderSectorDropdown();
    renderCategoryTabs();
    renderSubcategoryTabs();
    updateHero();
    renderProducts();
  };

  window.addEventListener('novapak:cms-products-updated', refreshCatalogView);
  window.addEventListener('novapak:cms-settings-updated', refreshCatalogView);

  refreshCatalogView();
});
