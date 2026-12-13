/**
 * Nova Pak Çanta Promosyon — Ortak Arayüz, Yana Kaydırmalı Hero Slider,
 * Aşağı İndikçe Şeffaflaşarak Kaybolan Hero ve Sabit WhatsApp Motoru
 */

document.addEventListener('DOMContentLoaded', () => {
  const header = document.getElementById('header');
  const cornerCategories = document.getElementById('cornerCategories');
  const categoriesTrigger = document.getElementById('categoriesTrigger');
  const navLinks = document.querySelectorAll('.site-header .nav-link');
  const revealElements = document.querySelectorAll('.reveal');
  const heroScrollStage = document.getElementById('heroScrollStage');
  const heroSection = document.getElementById('anasayfa');

  // 1. ÜST MENÜ SCROLL DURUMU, AKTİF SEKME & HERO AŞAĞI İNDİKÇE BİZLE GELİP ŞEFFAFLAŞMA EFEKTİ
  let ticking = false;

  const updateOnScroll = () => {
    const scrollY = window.scrollY || window.pageYOffset;

    if (header) {
      if (scrollY > 24) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
    }

    // Hero Aşağı İndikçe Bizle Geliyormuş Gibi (Sticky/Parallax Follow) Şeffaflaşarak Yok Olma Efekti
    if (heroScrollStage && heroSection) {
      const heroHeight = heroSection.offsetHeight || 760;
      const progress = Math.min(Math.max(scrollY / (heroHeight * 0.78), 0), 1);

      if (progress <= 0.005) {
        heroScrollStage.style.transform = 'translate3d(0, 0, 0) scale(1)';
        heroScrollStage.style.opacity = '1';
        heroScrollStage.style.filter = 'none';
        heroScrollStage.style.pointerEvents = 'auto';
      } else {
        // Kullanıcı aşağı indikçe Hero da aşağı doğru süzülerek eşlik eder ve şeffaflaşıp kaybolur
        const followY = scrollY * 0.46;
        const scaleVal = 1 - progress * 0.055;
        const opacityVal = Math.max(0, 1 - Math.pow(progress, 1.08) * 1.15);

        heroScrollStage.style.transform = `translate3d(0, ${followY.toFixed(1)}px, 0) scale(${scaleVal.toFixed(4)})`;
        heroScrollStage.style.opacity = String(opacityVal.toFixed(3));
        // Mobilde GPU repaints azaltmak için blur filtresini sadece masaüstünde çalıştır
        if (window.innerWidth > 768) {
          const blurVal = (progress * 4.5).toFixed(2);
          heroScrollStage.style.filter = `blur(${blurVal}px)`;
        } else {
          heroScrollStage.style.filter = 'none';
        }
        heroScrollStage.style.pointerEvents = opacityVal < 0.15 ? 'none' : 'auto';
      }
    }

    // Çok sayfalı yapıda her sayfanın kendi aktif menü sekmesi HTML üzerinde tanımlıdır.
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateOnScroll();

  // 2. HERO YANA KAYDIRMALI (SLIDER / CAROUSEL) MOTORU
  const slider = document.getElementById('heroSlider');
  const track = document.getElementById('heroSliderTrack');
  const slides = track ? Array.from(track.querySelectorAll('.hero-slide')) : [];
  const dots = Array.from(document.querySelectorAll('.hero-dot'));
  const prevBtn = document.getElementById('heroPrevBtn');
  const nextBtn = document.getElementById('heroNextBtn');

  if (slider && track && slides.length > 0) {
    let currentSlide = 0;
    const totalSlides = slides.length;
    let autoPlayTimer = null;
    const AUTO_PLAY_MS = 7500; // 7.5 saniyede bir dingin, minimalist ve akıcı geçiş

    // Dinamik track ve slayt genişlikleri (kaç slayt olursa olsun %100 tam ekran ve kusursuz matematiksel yerleşim)
    track.style.width = `${totalSlides * 100}%`;
    const slidePercent = 100 / totalSlides;
    slides.forEach((slide) => {
      slide.style.flex = `0 0 ${slidePercent}%`;
      slide.style.width = `${slidePercent}%`;
      slide.style.maxWidth = `${slidePercent}%`;
    });

    const goToSlide = (index) => {
      currentSlide = (index + totalSlides) % totalSlides;
      const stepPercent = 100 / totalSlides;
      track.style.transform = `translate3d(-${currentSlide * stepPercent}%, 0, 0)`;

      if (heroSection) {
        heroSection.setAttribute('data-hero-theme', String(currentSlide));
      }

      slides.forEach((slide, idx) => {
        const isActive = idx === currentSlide;
        slide.classList.toggle('is-active', isActive);
        const vid = slide.querySelector('video');
        if (vid) {
          if (slide.classList.contains('hero-slide--bardak')) {
            vid.playbackRate = 0.85; // Dingin, prestijli ve sakin yavaşlatılmış oynatım hızı
          }
          if (isActive) {
            if (vid.paused) {
              vid.play().catch(() => {});
            }
          } else {
            if (!vid.paused) {
              vid.pause();
            }
          }
        }
      });

      dots.forEach((dot, idx) => {
        const isCurrent = idx === currentSlide;
        dot.classList.toggle('is-active', isCurrent);
        dot.setAttribute('aria-selected', String(isCurrent));
      });
    };

    const startAutoPlay = () => {
      stopAutoPlay();
      autoPlayTimer = setInterval(() => {
        goToSlide(currentSlide + 1);
      }, AUTO_PLAY_MS);
    };

    const stopAutoPlay = () => {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        goToSlide(currentSlide - 1);
        startAutoPlay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        goToSlide(currentSlide + 1);
        startAutoPlay();
      });
    }

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const target = Number(dot.getAttribute('data-slide-to'));
        goToSlide(target);
        startAutoPlay();
      });
    });

    // Dokunmatik (Swipe) Kaydırma Desteği - Dikey Scroll Çakışmasını Engelleyen Akıllı Algoritma
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;
    slider.addEventListener(
      'touchstart',
      (e) => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
      },
      { passive: true }
    );
    slider.addEventListener(
      'touchend',
      (e) => {
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        const diffX = touchStartX - touchEndX;
        const diffY = touchStartY - touchEndY;
        // Yalnızca yatay kaydırma dikey kaydırmadan belirgin şekilde fazlaysa slayt değiştir
        if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
          if (diffX > 0) {
            goToSlide(currentSlide + 1);
          } else {
            goToSlide(currentSlide - 1);
          }
          startAutoPlay();
        }
      },
      { passive: true }
    );

    // Sekme değiştiğinde performansı koru
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });

    goToSlide(0);
    startAutoPlay();
  }

  // 3. SAĞ KÖŞE AÇILIR KATEGORİLER MENÜSÜ ETKİLEŞİMİ & DİNAMİK KATEGORİ LİSTESİ
  if (cornerCategories) {
    const dropdownGrid = cornerCategories.querySelector('.corner-dropdown__grid');
    const catalog = window.NOVA_PAK_CATALOG;
    if (dropdownGrid && catalog && Array.isArray(catalog.categories)) {
      dropdownGrid.innerHTML = catalog.categories
        .map(
          (cat) => `
            <a href="kategori.html?cat=${cat.slug}" class="dropdown-cat-item">
              <img src="${cat.featuredImage}" alt="${cat.title}" class="dropdown-cat-item__thumb" loading="lazy" />
              <div class="dropdown-cat-item__info">
                <span class="dropdown-cat-item__num">${cat.badge || 'Kategori'}</span>
                <span class="dropdown-cat-item__name">${cat.title}</span>
              </div>
            </a>
          `
        )
        .join('');
    }
  }

  if (categoriesTrigger && cornerCategories) {
    categoriesTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = cornerCategories.classList.toggle('is-open');
      categoriesTrigger.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!cornerCategories.contains(e.target)) {
        cornerCategories.classList.remove('is-open');
        categoriesTrigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 4. SCROLL REVEAL (KADEMELİ BELİRME) ANİMASYONLARI
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach((el, idx) => {
      if (!el.classList.contains('is-visible')) {
        el.style.transitionDelay = `${(idx % 4) * 75}ms`;
        revealObserver.observe(el);
      }
    });
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  // 5. SAĞ ALT SABİT WHATSAPP ("BİZE ULAŞIN") SİMGESİ VE AÇILIR SOHBET PENCERESİ
  const waFloatWrap = document.getElementById('whatsappFloatWrap');
  const waFloatBtn = document.getElementById('whatsappFloatBtn');
  const waPopup = document.getElementById('whatsappPopup');
  const waPopupClose = document.getElementById('waPopupClose');

  if (waFloatWrap && waFloatBtn && waPopup) {
    waFloatBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = waFloatWrap.classList.toggle('is-open');
      waPopup.setAttribute('aria-hidden', String(!isOpen));
    });

    if (waPopupClose) {
      waPopupClose.addEventListener('click', (e) => {
        e.stopPropagation();
        waFloatWrap.classList.remove('is-open');
        waPopup.setAttribute('aria-hidden', 'true');
      });
    }

    document.addEventListener('click', (e) => {
      if (!waFloatWrap.contains(e.target)) {
        waFloatWrap.classList.remove('is-open');
        waPopup.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // 6. ANASAYFA CANLI ÜRÜN VİTRİNİ (NOVA_PAK_CATALOG İLE DİNAMİK RENDER & FİLTRELEME)
  const filterPills = document.querySelectorAll('.home-filter-pill');
  const homeProductsGrid = document.getElementById('homeProductsGrid');
  const homeCatalogCta = document.getElementById('homeCatalogCta');

  if (homeProductsGrid && window.NOVA_PAK_CATALOG && Array.isArray(window.NOVA_PAK_CATALOG.products)) {
    const catalog = window.NOVA_PAK_CATALOG;

    const getCatObj = (id) => catalog.categories.find((c) => c.id === id);
    const getSecTitle = (id) => {
      const s = catalog.sectors.find((sec) => sec.id === id);
      return s ? s.title : id;
    };

    const buildHomeCard = (item) => {
      const catObj = getCatObj(item.category);
      const catName = catObj ? catObj.title : item.category;
      const subLabel = item.subcategoryTitle ? ` / ${item.subcategoryTitle}` : '';
      const waText = encodeURIComponent(
        `Merhaba Nova Pak, "${item.name}" (${catName}${subLabel}, Kod: ${item.id}) hakkında fiyat teklifi almak istiyorum.`
      );
      const waLink = `https://wa.me/${catalog.company.whatsapp}?text=${waText}`;

      const itemSectors = Array.isArray(item.sectors) ? item.sectors : [];
      const sectorChips = itemSectors
        .map((secId) => `<span class="product-sector-tag">${getSecTitle(secId)}</span>`)
        .join('');

      return `
        <article class="home-product-card overflow-hidden" data-cat="${item.category}">
          <div class="home-product-card__media overflow-hidden">
            <span class="home-product-card__sku">${item.id}</span>
            <span class="home-product-card__cat">${item.badge}</span>
            <img src="${item.image}" alt="${item.name}" class="home-product-card__img w-full h-full object-cover" loading="lazy" decoding="async" />
          </div>
          <div class="home-product-card__body">
            <div class="home-product-card__meta">
              <span class="product-cat-tag">${catName}</span>
              ${sectorChips}
            </div>
            <h3 class="home-product-card__title">${item.name}</h3>
            <p class="product-card__desc">${item.description}</p>
            <div class="home-product-card__foot">
              <span class="home-product-moq">Özel Baskılı İmalat</span>
              <a href="${waLink}" target="_blank" rel="noopener" class="home-product-btn">
                <span>Teklif Al &rarr;</span>
              </a>
            </div>
          </div>
        </article>
      `;
    };

    const pickHomeItems = (filterCat) => {
      if (filterCat === 'all') {
        // Her ana kategoriden dengeli öne çıkan seçki (Karton Bardak en sonda, toplam 15 kart)
        const quotas = [
          { cat: 'tela-canta', limit: 4 },
          { cat: 'ham-bez', limit: 3 },
          { cat: 'laminasyon', limit: 3 },
          { cat: 'dikisli-canta', limit: 2 },
          { cat: 'karton-bardak', limit: 3 }
        ];
        const picked = [];
        quotas.forEach(({ cat, limit }) => {
          const featuredInCat = catalog.products.filter((p) => p.category === cat && p.featured);
          const fallbackInCat = catalog.products.filter((p) => p.category === cat && !p.featured);
          picked.push(...featuredInCat.concat(fallbackInCat).slice(0, limit));
        });
        return picked;
      }

      const inCat = catalog.products.filter((p) => p.category === filterCat);
      const featured = inCat.filter((p) => p.featured);
      const others = inCat.filter((p) => !p.featured);
      return featured.concat(others).slice(0, 6);
    };

    const renderHomeShowcase = (filterCat = 'all') => {
      const items = pickHomeItems(filterCat);
      homeProductsGrid.innerHTML = items.map(buildHomeCard).join('');

      if (homeCatalogCta) {
        if (filterCat === 'all') {
          homeCatalogCta.href = 'kategori.html';
          homeCatalogCta.querySelector('span').textContent = `${catalog.products.length} Ürünün Tamamını Gör →`;
        } else {
          const catObj = getCatObj(filterCat);
          const totalInCat = catalog.products.filter((p) => p.category === filterCat).length;
          homeCatalogCta.href = `kategori.html?cat=${filterCat}`;
          homeCatalogCta.querySelector('span').textContent = `Tüm ${catObj ? catObj.title : ''} Ürünlerini Gör (${totalInCat}) →`;
        }
      }
    };

    let activeHomeFilter = 'all';

    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const targetCat = pill.getAttribute('data-filter') || 'all';
        activeHomeFilter = targetCat;
        filterPills.forEach((p) => p.classList.remove('is-active'));
        pill.classList.add('is-active');
        renderHomeShowcase(targetCat);
      });
    });

    const refreshHomeShowcase = () => {
      renderHomeShowcase(activeHomeFilter);
    };
    window.addEventListener('novapak:cms-products-updated', refreshHomeShowcase);
    window.addEventListener('novapak:cms-settings-updated', refreshHomeShowcase);

    renderHomeShowcase('all');
  }

  // 7. MOBİL MENÜ ÇEKMECESİ (DRAWER) ETKİLEŞİMİ
  const mobileToggle = document.getElementById('mobileNavToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileOverlay = document.getElementById('mobileDrawerOverlay');
  const mobileClose = document.getElementById('mobileDrawerClose');

  const openMobileDrawer = () => {
    if (mobileDrawer && mobileOverlay) {
      mobileDrawer.classList.add('is-active');
      mobileOverlay.classList.add('is-active');
      mobileDrawer.setAttribute('aria-hidden', 'false');
      if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }
  };

  const closeMobileDrawer = () => {
    if (mobileDrawer && mobileOverlay) {
      mobileDrawer.classList.remove('is-active');
      mobileOverlay.classList.remove('is-active');
      mobileDrawer.setAttribute('aria-hidden', 'true');
      if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  };

  if (mobileToggle) mobileToggle.addEventListener('click', openMobileDrawer);
  if (mobileClose) mobileClose.addEventListener('click', closeMobileDrawer);
  if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (cornerCategories) cornerCategories.classList.remove('is-open');
      if (waFloatWrap) waFloatWrap.classList.remove('is-open');
      closeMobileDrawer();
    }
  });

  // Dil ayarını Türkçe olarak sabitle
  try {
    localStorage.removeItem('novapak_lang');
    document.documentElement.lang = 'tr';
  } catch (e) {}

  // 7. ÜRÜN RESMİ BÜYÜTEÇ (IMAGE MAGNIFIER / ZOOM) MODÜLÜ
  function initProductImageMagnifier() {
    // Dokunmatik ekranlarda ve mobilde (992px altı) büyüteci devre dışı bırak
    const isTouchOrMobile =
      window.matchMedia('(hover: none) or (pointer: coarse)').matches ||
      window.innerWidth < 992;
    if (isTouchOrMobile) return;

    let lens = document.getElementById('productZoomLens');
    if (!lens) {
      lens = document.createElement('div');
      lens.id = 'productZoomLens';
      lens.className = 'product-zoom-lens';
      lens.setAttribute('aria-hidden', 'true');
      document.body.appendChild(lens);
    }

    const ZOOM_FACTOR = 2.4;
    const LENS_SIZE = 210;
    let currentMedia = null;
    let currentImg = null;

    const hideLens = () => {
      lens.classList.remove('is-active');
      currentMedia = null;
      currentImg = null;
    };

    document.addEventListener('mouseover', (e) => {
      if (window.innerWidth < 992) return;

      const media = e.target.closest(
        '.product-card__media, .home-product-card__media, .corp-series-card__media'
      );
      if (!media) return;

      const img = media.querySelector('img');
      if (!img) return;

      const imgSrc = img.currentSrc || img.src;
      if (!imgSrc) return;

      currentMedia = media;
      currentImg = img;

      lens.style.backgroundImage = `url("${imgSrc}")`;
      lens.classList.add('is-active');
    });

    document.addEventListener('mousemove', (e) => {
      if (!currentMedia || !currentImg) return;

      const rect = currentMedia.getBoundingClientRect();

      // Fare görsel sınırlarından dışarı çıktıysa hemen kapat
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        hideLens();
        return;
      }

      // Oransal koordinatlar
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const pctX = Math.max(0, Math.min(100, (mouseX / rect.width) * 100));
      const pctY = Math.max(0, Math.min(100, (mouseY / rect.height) * 100));

      // Büyüteç konumlandırması (imlecin yanında, ekran sınırlarına göre zekice kaydırılır)
      let targetLeft = e.clientX + 25;
      let targetTop = e.clientY - LENS_SIZE / 2;

      // Sağ ekrandan taşma kontrolü (ekranın sağına sığmazsa imlecin soluna al)
      if (targetLeft + LENS_SIZE + 20 > window.innerWidth) {
        targetLeft = e.clientX - LENS_SIZE - 25;
      }

      // Üst ve alt ekran sınır kontrolleri
      if (targetTop < 20) {
        targetTop = 20;
      } else if (targetTop + LENS_SIZE + 20 > window.innerHeight) {
        targetTop = window.innerHeight - LENS_SIZE - 20;
      }

      lens.style.left = `${Math.round(targetLeft)}px`;
      lens.style.top = `${Math.round(targetTop)}px`;

      // Büyütülmüş görsel boyutu ve odak noktası
      const bgW = rect.width * ZOOM_FACTOR;
      const bgH = rect.height * ZOOM_FACTOR;
      lens.style.backgroundSize = `${Math.round(bgW)}px ${Math.round(bgH)}px`;
      lens.style.backgroundPosition = `${pctX.toFixed(2)}% ${pctY.toFixed(2)}%`;
    });

    document.addEventListener('mouseout', (e) => {
      if (!currentMedia) return;
      const related = e.relatedTarget;
      if (!related || !currentMedia.contains(related)) {
        hideLens();
      }
    });

    window.addEventListener('scroll', hideLens, { passive: true });
  }

  initProductImageMagnifier();

  // 8. 4 ANA KATEGORİ (1 2 3 4) MOBİL YANA KAYDIRMALI SLIDER KONTROLÜ
  function initCorpSeriesMobileSlider() {
    const corpGrid = document.getElementById('corpSeriesGrid');
    const corpDots = document.querySelectorAll('#corpSeriesDots .corp-series-dot');
    const corpPrev = document.getElementById('corpSeriesPrev');
    const corpNext = document.getElementById('corpSeriesNext');

    if (!corpGrid) return;

    const getCardWidth = () => {
      const card = corpGrid.querySelector('.corp-series-card');
      return card ? card.offsetWidth + 16 : 300;
    };

    const updateActiveDot = () => {
      const cardWidth = getCardWidth();
      const activeIdx = Math.min(
        corpDots.length - 1,
        Math.max(0, Math.round(corpGrid.scrollLeft / cardWidth))
      );
      corpDots.forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === activeIdx);
      });
    };

    corpGrid.addEventListener('scroll', () => {
      window.requestAnimationFrame(updateActiveDot);
    }, { passive: true });

    corpDots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = Number(dot.getAttribute('data-index') || 0);
        const cardWidth = getCardWidth();
        corpGrid.scrollTo({
          left: idx * cardWidth,
          behavior: 'smooth'
        });
      });
    });

    if (corpPrev) {
      corpPrev.addEventListener('click', () => {
        const cardWidth = getCardWidth();
        corpGrid.scrollBy({ left: -cardWidth, behavior: 'smooth' });
      });
    }

    if (corpNext) {
      corpNext.addEventListener('click', () => {
        const cardWidth = getCardWidth();
        corpGrid.scrollBy({ left: cardWidth, behavior: 'smooth' });
      });
    }
  }

  initCorpSeriesMobileSlider();

  // 9. ANASAYFA PROMOSYON KATEGORİLERİ TEK SIRA KARUSEL + FARE KENAR KAYDIRMA
  function initHomePromoCategoriesCarousel() {
    const section = document.getElementById('promosyon-kategorileri');
    const carousel = document.getElementById('homePromoCatCarousel');
    const track = document.getElementById('homePromoCatTrack');
    const prevBtn = document.getElementById('homePromoCatPrev');
    const nextBtn = document.getElementById('homePromoCatNext');

    if (!section || !track) return;

    const intFmt = new Intl.NumberFormat('tr-TR');
    const trMap = {
      ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i', I: 'i',
      ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u'
    };

    const slugify = (name) =>
      String(name || '')
        .split('')
        .map((ch) => trMap[ch] || ch)
        .join('')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const esc = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const updateEdges = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const left = track.scrollLeft;
      if (carousel) {
        carousel.classList.toggle('has-left-fade', left > 6);
        carousel.classList.toggle('no-right-fade', maxScroll - left <= 6);
      }
      if (prevBtn) prevBtn.disabled = left <= 4;
      if (nextBtn) nextBtn.disabled = maxScroll - left <= 4;
    };

    let edgeRafId = null;
    let edgeTargetVel = 0;
    let edgeCurrentVel = 0;
    let edgeLastTs = 0;
    let edgePauseUntil = 0;

    const stopEdgeScroll = (immediate = false) => {
      if (edgeRafId) {
        cancelAnimationFrame(edgeRafId);
        edgeRafId = null;
      }
      if (immediate) {
        edgeTargetVel = 0;
        edgeCurrentVel = 0;
      }
      track.classList.remove('is-edge-scrolling');
    };

    const startEdgeScrollLoop = () => {
      if (edgeRafId) return;
      track.classList.add('is-edge-scrolling');
      edgeLastTs = performance.now();

      const step = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - edgeLastTs) / 1000));
        edgeLastTs = now;

        const rate = edgeTargetVel === 0 ? 18 : 9;
        const smoothing = Math.min(1, dt * rate);
        edgeCurrentVel += (edgeTargetVel - edgeCurrentVel) * smoothing;

        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const prevLeft = track.scrollLeft;

        if (Math.abs(edgeCurrentVel) > 12) {
          const nextLeft = Math.max(0, Math.min(maxScroll, prevLeft + edgeCurrentVel * dt));
          track.scrollLeft = nextLeft;

          if (
            (edgeCurrentVel < 0 && nextLeft <= 0.5) ||
            (edgeCurrentVel > 0 && nextLeft >= maxScroll - 0.5)
          ) {
            stopEdgeScroll(true);
            updateEdges();
            return;
          }
          edgeRafId = requestAnimationFrame(step);
        } else if (edgeTargetVel === 0) {
          stopEdgeScroll(true);
        } else {
          edgeRafId = requestAnimationFrame(step);
        }
      };

      edgeRafId = requestAnimationFrame(step);
    };

    const stepScroll = (dir) => {
      stopEdgeScroll(true);
      edgePauseUntil = performance.now() + 550;
      const amount = Math.max(360, Math.round(track.clientWidth * 0.72));
      track.scrollBy({ left: dir * amount, behavior: 'smooth' });
    };

    if (prevBtn) prevBtn.addEventListener('click', () => stepScroll(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => stepScroll(1));

    const hoverTarget = carousel || track;
    hoverTarget.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (performance.now() < edgePauseUntil) return;

      const rect = hoverTarget.getBoundingClientRect();
      if (!rect.width) return;

      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll <= 4) {
        edgeTargetVel = 0;
        return;
      }

      const relX = e.clientX - rect.left;
      const edgeZone = Math.min(185, Math.max(96, rect.width * 0.16));
      const minSpeed = 105;
      const maxSpeed = 540;

      let targetVel = 0;
      if (relX < edgeZone && track.scrollLeft > 0) {
        const ratio = Math.min(1, Math.max(0, (edgeZone - relX) / edgeZone));
        targetVel = -(minSpeed + (maxSpeed - minSpeed) * ratio * ratio);
      } else if (relX > rect.width - edgeZone && track.scrollLeft < maxScroll) {
        const ratio = Math.min(1, Math.max(0, (relX - (rect.width - edgeZone)) / edgeZone));
        targetVel = minSpeed + (maxSpeed - minSpeed) * ratio * ratio;
      }

      edgeTargetVel = targetVel;
      if (targetVel !== 0 && !edgeRafId) {
        startEdgeScrollLoop();
      }
    });

    hoverTarget.addEventListener('pointerleave', () => {
      edgeTargetVel = 0;
    });

    hoverTarget.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      stopEdgeScroll(true);
      edgePauseUntil = performance.now() + 650;
    });

    track.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges, { passive: true });
    requestAnimationFrame(updateEdges);

    fetch('./promosyonlar.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const rawList = Array.isArray(data) ? data : data.urunler || data.products || [];
        const items = rawList.filter((item) => {
          const stock = Number(item.stok ?? item.stock ?? 0);
          const name = String(item.urun_adi || item.name || '').trim();
          return name && stock > 0;
        });

        if (items.length === 0) {
          if (!track.children.length) section.style.display = 'none';
          return;
        }

        const counts = new Map();
        const firstImages = new Map();
        items.forEach((item) => {
          const cat = String(item.ana_kategori || item.kategori || 'Genel Promosyon').trim();
          const img = String(item.gorsel_url || item.image || '').trim();
          counts.set(cat, (counts.get(cat) || 0) + 1);
          if (!firstImages.has(cat) && img) firstImages.set(cat, img);
        });

        const sortedCats = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
        const tabs = [['all', items.length], ...sortedCats];
        const anyFallback =
          items.find((i) => i.gorsel_url || i.image)?.gorsel_url ||
          './assets/images/brand/nova-pak-logo-clean.png';

        track.innerHTML = tabs
          .map(([catName, count]) => {
            const isAll = catName === 'all';
            const label = isAll ? 'Tüm Promosyonlar' : esc(catName);
            const href = isAll ? 'promosyon.html' : `promosyon.html?cat=${encodeURIComponent(catName)}`;
            const fallbackImg = isAll ? anyFallback : firstImages.get(catName) || anyFallback;
            const slug = slugify(catName);
            const primaryImg = isAll
              ? './assets/images/categories/tum-promosyonlar.webp'
              : slug
              ? `./assets/images/categories/${slug}.webp`
              : fallbackImg;
            const countLabel = `${intFmt.format(count)} Ürün`;

            return `
              <a href="${href}" class="promo-cat-card">
                <div class="promo-cat-card__media">
                  <img
                    src="${esc(primaryImg)}"
                    alt="${label}"
                    class="promo-cat-card__img"
                    loading="lazy"
                    decoding="async"
                    onerror="this.onerror=null;this.src='${esc(fallbackImg)}';"
                  />
                  <span class="promo-cat-card__count">${countLabel}</span>
                </div>
                <div class="promo-cat-card__body">
                  <span class="promo-cat-card__title">${label}</span>
                  <span class="promo-cat-card__indicator" aria-hidden="true"></span>
                </div>
              </a>
            `;
          })
          .join('');

        requestAnimationFrame(updateEdges);
      })
      .catch(() => {
        if (!track.children.length) section.style.display = 'none';
      });
  }

  initHomePromoCategoriesCarousel();

});
