/**
 * Nova Pak Çanta & Promosyon — Dahili Yönetim Paneli (/admin)
 * Saf ES Modules — Harici build veya framework bağımlılığı yoktur.
 */

import { api, setUnauthorizedHandler } from './api.js';
import { loadCorporateTab } from './corporate.js';
import { loadHomepageTab } from './homepage.js';
import {
  bindImageUpload,
  closeModal,
  confirmAction,
  esc,
  formatDateTime,
  formatNumber,
  formatPrice,
  openModal,
  setButtonLoading,
  showToast,
} from './ui.js';

// -----------------------------------------------------------------------------
// Uygulama Durumu
// -----------------------------------------------------------------------------
const state = {
  user: null,
  activeTab: 'dashboard',
  categories: [],
  sectors: [],
  references: [],
  settings: {},
  products: {
    items: [],
    total: 0,
    page: 1,
    limit: 50,
    q: '',
    category: 'all',
    sector: 'all',
    source: '',
    is_active: '',
    selectedIds: new Set(),
  },
};

const TAB_META = {
  dashboard: {
    title: 'Özet & XML Servisi',
    subtitle: 'Sistem durumu, katalog sayıları ve XML senkronizasyon kayıtları',
  },
  products: {
    title: 'Ürün Yönetimi',
    subtitle: 'Manuel ve XML ürünlerini filtreleyin, düzenleyin ve toplu iskonto uygulayın',
  },
  categories: {
    title: 'Kategori Yönetimi',
    subtitle: 'Kategorileri sıralayın, aktif/pasif yapın ve kategori bazlı iskonto tanımlayın',
  },
  sectors: {
    title: 'Sektör Yönetimi',
    subtitle: 'Sektör tanımlarını oluşturun ve ürün eşleştirmelerini yönetin',
  },
  references: {
    title: 'Referanslar',
    subtitle: 'Kurumsal referans kartlarını ve logolarını yönetin',
  },
  homepage: {
    title: 'Ana Sayfa & Vitrin',
    subtitle: 'Ana sayfa bölümlerini yukarıdan aşağıya 5 akordeon kart halinde düzenleyin',
  },
  corporate: {
    title: 'Kurumsal Yönetim',
    subtitle: 'Kurumsal butonları, özel sayfaları ve 6 kurumsal bölüm içeriğini yönetin',
  },
  settings: {
    title: 'Site Ayarları',
    subtitle: 'İletişim & WhatsApp, Menü & Footer ve Genel SEO ayarları',
  },
};

// -----------------------------------------------------------------------------
// DOM Referansları
// -----------------------------------------------------------------------------
const bootScreen = document.getElementById('bootScreen');
const loginView = document.getElementById('loginView');
const adminShell = document.getElementById('adminShell');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const loginPassword = document.getElementById('loginPassword');
const togglePasswordBtn = document.getElementById('togglePasswordBtn');
const logoutBtn = document.getElementById('logoutBtn');
const adminUsernameLabel = document.getElementById('adminUsernameLabel');
const adminAvatarLetter = document.getElementById('adminAvatarLetter');

const sidebar = document.getElementById('adminSidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const sidebarOpenBtn = document.getElementById('sidebarOpenBtn');
const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
const pageTitle = document.getElementById('pageTitle');
const pageSubtitle = document.getElementById('pageSubtitle');

// -----------------------------------------------------------------------------
// Görünüm Geçişleri & Oturum Akışı
// -----------------------------------------------------------------------------
function showLoginView() {
  bootScreen.classList.add('is-hidden');
  adminShell.classList.add('is-hidden');
  loginView.classList.remove('is-hidden');
  state.user = null;
}

function showAdminShell(user) {
  state.user = user;
  const uname = user?.username || 'admin';
  adminUsernameLabel.textContent = uname;
  adminAvatarLetter.textContent = uname.charAt(0).toUpperCase();

  bootScreen.classList.add('is-hidden');
  loginView.classList.add('is-hidden');
  adminShell.classList.remove('is-hidden');
}

function closeSidebarMobile() {
  sidebar.classList.remove('is-open');
  sidebarOverlay.classList.remove('is-open');
}

if (sidebarOpenBtn) {
  sidebarOpenBtn.addEventListener('click', () => {
    sidebar.classList.add('is-open');
    sidebarOverlay.classList.add('is-open');
  });
}
if (sidebarCloseBtn) sidebarCloseBtn.addEventListener('click', closeSidebarMobile);
if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebarMobile);

if (togglePasswordBtn && loginPassword) {
  togglePasswordBtn.addEventListener('click', () => {
    loginPassword.type = loginPassword.type === 'password' ? 'text' : 'password';
  });
}

setUnauthorizedHandler(() => {
  showToast('Oturumunuz sona erdi, lütfen tekrar giriş yapın.', 'error');
  showLoginView();
});

async function checkSessionAndBoot() {
  try {
    const res = await api.get('/api/auth/me', { skipAuthRedirect: true });
    if (res?.authenticated) {
      showAdminShell(res.user);
      await loadSharedLookups();
      const hashTab = window.location.hash.replace('#', '');
      await switchTab(TAB_META[hashTab] ? hashTab : 'dashboard');
      return;
    }
  } catch {
    // Oturum yok -> Giriş ekranı
  }
  showLoginView();
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('is-hidden');
  const username = document.getElementById('loginUsername').value.trim();
  const password = loginPassword.value;

  setButtonLoading(loginSubmitBtn, true, 'Giriş yapılıyor...');
  try {
    const res = await api.post('/api/auth/login', { username, password }, { skipAuthRedirect: true });
    loginPassword.value = '';
    showAdminShell(res.user);
    showToast('Başarıyla giriş yapıldı.', 'success');
    await loadSharedLookups();
    await switchTab('dashboard');
  } catch (err) {
    loginError.textContent = err.message || 'Giriş başarısız.';
    loginError.classList.remove('is-hidden');
  } finally {
    setButtonLoading(loginSubmitBtn, false);
  }
});

logoutBtn.addEventListener('click', async () => {
  setButtonLoading(logoutBtn, true, 'Çıkılıyor...');
  try {
    await api.post('/api/auth/logout', {}, { skipAuthRedirect: true });
  } catch {
    // sessiz geç
  } finally {
    setButtonLoading(logoutBtn, false);
    closeSidebarMobile();
    showLoginView();
    showToast('Oturum kapatıldı.', 'info');
  }
});

// -----------------------------------------------------------------------------
// Sekme Yönlendirme
// -----------------------------------------------------------------------------
async function switchTab(tabName) {
  const target = TAB_META[tabName] ? tabName : 'dashboard';
  state.activeTab = target;
  window.history.replaceState(null, '', `#${target}`);

  document.querySelectorAll('.nav-btn[data-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === target);
  });

  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('is-hidden', panel.id !== `tab-${target}`);
  });

  pageTitle.textContent = TAB_META[target].title;
  pageSubtitle.textContent = TAB_META[target].subtitle;
  closeSidebarMobile();

  try {
    if (target === 'dashboard') await loadDashboard();
    if (target === 'products') {
      await loadSharedLookups();
      await loadProducts();
    }
    if (target === 'categories') await loadCategoriesTable();
    if (target === 'sectors') await loadSectorsTable();
    if (target === 'references') await loadReferencesGrid();
    if (target === 'homepage') await loadHomepageTab();
    if (target === 'corporate') await loadCorporateTab();
    if (target === 'settings') await loadSettingsForm();
  } catch (err) {
    showToast(err.message || 'Veriler yüklenirken hata oluştu.', 'error');
  }
}

document.querySelectorAll('.nav-btn[data-tab], [data-tab-link]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = el.dataset.tab || el.dataset.tabLink;
    if (tab) switchTab(tab);
  });
});

async function loadSharedLookups() {
  const [catRes, secRes] = await Promise.all([
    api.get('/api/admin/categories'),
    api.get('/api/admin/sectors'),
  ]);
  state.categories = catRes.categories || [];
  state.sectors = secRes.sectors || [];
  populateProductFilterSelects();
}

// =============================================================================
// 1. ÖZET & XML SERVİSİ
// =============================================================================
async function loadDashboard() {
  const [statsRes, logsRes] = await Promise.all([
    api.get('/api/admin/stats'),
    api.get('/api/admin/sync-logs'),
  ]);

  const s = statsRes.stats || {};
  document.getElementById('kpiTotalProducts').textContent = formatNumber(s.total_products);
  document.getElementById('kpiProductsSplit').textContent = `Manuel: ${formatNumber(s.manual_products)} • XML: ${formatNumber(s.xml_products)}`;

  document.getElementById('kpiActiveProducts').textContent = formatNumber(s.active_products);
  document.getElementById('kpiPassiveProducts').textContent = `Pasif: ${formatNumber(s.passive_products)} • Stoksuz: ${formatNumber(s.out_of_stock_products)}`;

  document.getElementById('kpiTotalCategories').textContent = formatNumber(s.total_categories);
  document.getElementById('kpiActiveCategories').textContent = `Aktif: ${formatNumber(s.active_categories)} • Sektör: ${formatNumber(s.total_sectors)}`;

  document.getElementById('kpiTotalReferences').textContent = formatNumber(s.total_references);
  document.getElementById('kpiActiveReferences').textContent = `Aktif: ${formatNumber(s.active_references)}`;

  renderSyncLogs(logsRes.logs || []);
}

function renderSyncLogs(logs) {
  const tbody = document.getElementById('syncLogsTbody');
  if (!logs.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Henüz XML senkronizasyon kaydı bulunmuyor.</td></tr>';
    return;
  }

  tbody.innerHTML = logs
    .map((log) => {
      const badgeCls =
        log.status === 'success'
          ? 'badge--success'
          : log.status === 'error'
          ? 'badge--danger'
          : 'badge--warning';
      const statusLabel =
        log.status === 'success' ? 'Başarılı' : log.status === 'error' ? 'Hata' : 'Atlandı';

      return `
        <tr>
          <td>${esc(formatDateTime(log.created_at))}</td>
          <td><span class="badge ${badgeCls}">${statusLabel}</span></td>
          <td class="num">${formatNumber(log.added_count)}</td>
          <td class="num">${formatNumber(log.updated_count)}</td>
          <td class="num">${formatNumber(log.out_of_stock_count)}</td>
          <td>${log.error_message ? esc(log.error_message) : '<span class="cell-sub">Sorunsuz tamamlandı</span>'}</td>
        </tr>
      `;
    })
    .join('');
}

const syncXmlNowBtn = document.getElementById('syncXmlNowBtn');
const refreshLogsBtn = document.getElementById('refreshLogsBtn');

if (refreshLogsBtn) {
  refreshLogsBtn.addEventListener('click', async () => {
    setButtonLoading(refreshLogsBtn, true, 'Yenileniyor...');
    try {
      await loadDashboard();
      showToast('Özet ve senkronizasyon kayıtları yenilendi.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(refreshLogsBtn, false);
    }
  });
}

if (syncXmlNowBtn) {
  syncXmlNowBtn.addEventListener('click', async () => {
    setButtonLoading(syncXmlNowBtn, true, 'Senkronize ediliyor...');
    try {
      const res = await api.post('/api/admin/sync-xml', {});
      showToast(
        `XML güncellendi: ${res.added_count} eklendi, ${res.updated_count} güncellendi, ${res.out_of_stock_count} stoksuz.`,
        'success',
        5500
      );
      await loadDashboard();
    } catch (err) {
      showToast(err.message || 'XML senkronizasyonu başarısız.', 'error', 5500);
      await loadDashboard().catch(() => {});
    } finally {
      setButtonLoading(syncXmlNowBtn, false);
    }
  });
}

// =============================================================================
// 2. ÜRÜN YÖNETİMİ + TOPLU İŞLEM + MODAL
// =============================================================================
const prodSearchInput = document.getElementById('prodSearchInput');
const prodCategoryFilter = document.getElementById('prodCategoryFilter');
const prodSectorFilter = document.getElementById('prodSectorFilter');
const prodSourceFilter = document.getElementById('prodSourceFilter');
const prodStatusFilter = document.getElementById('prodStatusFilter');
const prodLimitSelect = document.getElementById('prodLimitSelect');
const prodResetFiltersBtn = document.getElementById('prodResetFiltersBtn');
const prodSelectAll = document.getElementById('prodSelectAll');
const bulkTargetMode = document.getElementById('bulkTargetMode');
const bulkCategorySelect = document.getElementById('bulkCategorySelect');
const bulkDiscountInput = document.getElementById('bulkDiscountInput');
const bulkApplyDiscountBtn = document.getElementById('bulkApplyDiscountBtn');
const bulkClearDiscountBtn = document.getElementById('bulkClearDiscountBtn');
const bulkActivateBtn = document.getElementById('bulkActivateBtn');
const bulkDeactivateBtn = document.getElementById('bulkDeactivateBtn');

function populateProductFilterSelects() {
  const prevCat = prodCategoryFilter.value;
  const prevBulkCat = bulkCategorySelect.value;
  const prevSec = prodSectorFilter.value;

  const catOptions = state.categories
    .map((c) => `<option value="${c.id}">${esc(c.name)} (${formatNumber(c.product_count)})</option>`)
    .join('');

  prodCategoryFilter.innerHTML = `<option value="all">Tüm Kategoriler</option>${catOptions}`;
  bulkCategorySelect.innerHTML = `<option value="">Kategori seçin...</option>${catOptions}`;

  if (prevCat && [...prodCategoryFilter.options].some((o) => o.value === prevCat)) {
    prodCategoryFilter.value = prevCat;
  }
  if (prevBulkCat && [...bulkCategorySelect.options].some((o) => o.value === prevBulkCat)) {
    bulkCategorySelect.value = prevBulkCat;
  }

  const secOptions = state.sectors
    .map((s) => `<option value="${s.id}">${esc(s.name)}</option>`)
    .join('');
  prodSectorFilter.innerHTML = `<option value="all">Tüm Sektörler</option>${secOptions}`;
  if (prevSec && [...prodSectorFilter.options].some((o) => o.value === prevSec)) {
    prodSectorFilter.value = prevSec;
  }
}

function updateBulkSelectionLabel() {
  const count = state.products.selectedIds.size;
  const selOpt = bulkTargetMode.querySelector('option[value="selected"]');
  if (selOpt) {
    selOpt.textContent = `Seçili Ürünler (${count})`;
  }
  bulkCategorySelect.classList.toggle('is-hidden', bulkTargetMode.value !== 'category');
}

async function loadProducts() {
  const p = state.products;
  const params = new URLSearchParams();
  params.set('page', String(p.page));
  params.set('limit', String(p.limit));
  if (p.q) params.set('q', p.q);
  if (p.category && p.category !== 'all') params.set('category', p.category);
  if (p.sector && p.sector !== 'all') params.set('sector', p.sector);
  if (p.source) params.set('source', p.source);
  if (p.is_active !== '') params.set('is_active', p.is_active);

  const tbody = document.getElementById('productsTbody');
  tbody.innerHTML = '<tr><td colspan="11" class="table-empty">Ürünler yükleniyor...</td></tr>';

  const res = await api.get(`/api/admin/products?${params.toString()}`);
  p.items = res.products || [];
  p.total = Number(res.total ?? 0);
  p.selectedIds.clear();
  prodSelectAll.checked = false;
  updateBulkSelectionLabel();

  renderProductsTable();
  renderProductsPagination();
}

function renderProductsTable() {
  const tbody = document.getElementById('productsTbody');
  const summary = document.getElementById('productsSummaryText');
  const { items, total, page, limit } = state.products;

  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  summary.textContent = `Toplam ${formatNumber(total)} ürün (${formatNumber(start)}–${formatNumber(end)} arası gösteriliyor)`;

  if (!items.length) {
    tbody.innerHTML = '<tr><td colspan="11" class="table-empty">Seçili filtrelere uygun ürün bulunamadı.</td></tr>';
    return;
  }

  tbody.innerHTML = items
    .map((item) => {
      const thumbHtml = item.image_url
        ? `<img src="${esc(item.image_url)}" alt="" class="thumb-img" loading="lazy" />`
        : `<div class="thumb-placeholder">Yok</div>`;

      const srcBadge =
        item.source === 'xml'
          ? '<span class="badge badge--xml">XML</span>'
          : '<span class="badge badge--manual">Manuel</span>';

      const stockBadge =
        item.stock > 10
          ? `<span class="badge badge--success">${formatNumber(item.stock)}</span>`
          : item.stock > 0
          ? `<span class="badge badge--warning">${formatNumber(item.stock)}</span>`
          : `<span class="badge badge--danger">Stoksuz</span>`;

      const isCustomDiscount = item.discount_rate !== null && item.discount_rate !== undefined;
      const discText = `%${item.effective_discount_rate}`;
      const discNote = isCustomDiscount
        ? '<span class="discount-note">Özel</span>'
        : item.category_discount_rate > 0
        ? '<span class="discount-note">Kategori</span>'
        : '';

      const sectorList = (item.sectors || []).map((s) => s.name).join(', ');

      return `
        <tr data-product-id="${item.id}">
          <td class="col-check">
            <input type="checkbox" class="prod-row-check" value="${item.id}" aria-label="${esc(item.name)} seç" />
          </td>
          <td class="col-thumb">${thumbHtml}</td>
          <td>
            <span class="sku-code">${esc(item.sku)}</span>
            <div style="margin-top:4px">${srcBadge}</div>
          </td>
          <td>
            <span class="cell-title">${esc(item.name)}</span>
            ${sectorList ? `<span class="cell-sub">${esc(sectorList)}</span>` : ''}
          </td>
          <td>${item.category_name ? esc(item.category_name) : '<span class="cell-sub">Kategorisiz</span>'}</td>
          <td class="num">${formatPrice(item.base_price)}</td>
          <td class="num">${discText}${discNote}</td>
          <td class="num"><span class="price-net">${formatPrice(item.final_price)}</span></td>
          <td class="num">${stockBadge}</td>
          <td>
            <label class="switch" title="Aktif / Pasif">
              <input type="checkbox" class="prod-active-toggle" data-id="${item.id}" ${item.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </label>
          </td>
          <td class="col-actions">
            <div class="row-actions">
              <button type="button" class="icon-btn prod-edit-btn" data-id="${item.id}" title="Düzenle" aria-label="Düzenle">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="icon-btn icon-btn--danger prod-del-btn" data-id="${item.id}" title="Sil" aria-label="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  // Checkbox olayları
  tbody.querySelectorAll('.prod-row-check').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = Number(cb.value);
      if (cb.checked) state.products.selectedIds.add(id);
      else state.products.selectedIds.delete(id);
      prodSelectAll.checked =
        state.products.items.length > 0 &&
        state.products.selectedIds.size === state.products.items.length;
      updateBulkSelectionLabel();
    });
  });

  // Tek tıkla Aktif/Pasif toggle
  tbody.querySelectorAll('.prod-active-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/products/${id}`, { is_active: nextVal });
        showToast(nextVal ? 'Ürün aktif edildi.' : 'Ürün pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message || 'Durum güncellenemedi.', 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  // Düzenle / Sil butonları
  tbody.querySelectorAll('.prod-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = state.products.items.find((x) => x.id === Number(btn.dataset.id));
      if (item) openProductModal(item);
    });
  });

  tbody.querySelectorAll('.prod-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.products.items.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const ok = await confirmAction(`"${item.name}" (${item.sku}) ürününü kalıcı olarak silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/products/${item.id}`);
        showToast('Ürün silindi.', 'success');
        await loadProducts();
      } catch (err) {
        showToast(err.message || 'Ürün silinemedi.', 'error');
      }
    });
  });
}

function renderProductsPagination() {
  const bar = document.getElementById('productsPagination');
  const { total, page, limit } = state.products;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const pages = [];
  const startP = Math.max(1, page - 2);
  const endP = Math.min(totalPages, page + 2);
  if (startP > 1) pages.push(1);
  if (startP > 2) pages.push('...');
  for (let p = startP; p <= endP; p++) pages.push(p);
  if (endP < totalPages - 1) pages.push('...');
  if (endP < totalPages) pages.push(totalPages);

  bar.innerHTML = `
    <div class="pagination-bar__info">Sayfa ${page} / ${totalPages} (${formatNumber(total)} kayıt)</div>
    <div class="pagination-bar__btns">
      <button type="button" class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>&laquo; Önceki</button>
      ${pages
        .map((p) =>
          p === '...'
            ? '<span style="padding:0 6px;color:var(--text-muted)">…</span>'
            : `<button type="button" class="page-btn ${p === page ? 'is-active' : ''}" data-page="${p}">${p}</button>`
        )
        .join('')}
      <button type="button" class="page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>Sonraki &raquo;</button>
    </div>
  `;

  bar.querySelectorAll('.page-btn[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextP = Number(btn.dataset.page);
      if (nextP >= 1 && nextP <= totalPages && nextP !== state.products.page) {
        state.products.page = nextP;
        loadProducts().catch((err) => showToast(err.message, 'error'));
      }
    });
  });
}

// Ürün filtre olayları
let searchTimer = null;
prodSearchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.products.q = prodSearchInput.value.trim();
    state.products.page = 1;
    loadProducts().catch((err) => showToast(err.message, 'error'));
  }, 260);
});

[
  [prodCategoryFilter, 'category'],
  [prodSectorFilter, 'sector'],
  [prodSourceFilter, 'source'],
  [prodStatusFilter, 'is_active'],
].forEach(([el, key]) => {
  el.addEventListener('change', () => {
    state.products[key] = el.value;
    state.products.page = 1;
    loadProducts().catch((err) => showToast(err.message, 'error'));
  });
});

prodLimitSelect.addEventListener('change', () => {
  state.products.limit = Number(prodLimitSelect.value) || 50;
  state.products.page = 1;
  loadProducts().catch((err) => showToast(err.message, 'error'));
});

prodResetFiltersBtn.addEventListener('click', () => {
  prodSearchInput.value = '';
  prodCategoryFilter.value = 'all';
  prodSectorFilter.value = 'all';
  prodSourceFilter.value = '';
  prodStatusFilter.value = '';
  state.products.q = '';
  state.products.category = 'all';
  state.products.sector = 'all';
  state.products.source = '';
  state.products.is_active = '';
  state.products.page = 1;
  loadProducts().catch((err) => showToast(err.message, 'error'));
});

prodSelectAll.addEventListener('change', () => {
  const checked = prodSelectAll.checked;
  state.products.selectedIds.clear();
  document.querySelectorAll('.prod-row-check').forEach((cb) => {
    cb.checked = checked;
    if (checked) state.products.selectedIds.add(Number(cb.value));
  });
  updateBulkSelectionLabel();
});

bulkTargetMode.addEventListener('change', updateBulkSelectionLabel);

function getBulkTargetPayload() {
  if (bulkTargetMode.value === 'category') {
    const catId = Number(bulkCategorySelect.value);
    if (!catId) {
      showToast('Lütfen toplu işlem uygulanacak kategoriyi seçin.', 'error');
      return null;
    }
    return { category_id: catId };
  }
  const ids = Array.from(state.products.selectedIds);
  if (ids.length === 0) {
    showToast('Lütfen tablodan en az bir ürün seçin veya "Kategori Bazlı" moduna geçin.', 'error');
    return null;
  }
  return { product_ids: ids };
}

async function runBulkAction(btn, payload, successMsg) {
  setButtonLoading(btn, true, 'Uygulanıyor...');
  try {
    const res = await api.post('/api/admin/products/bulk', payload);
    showToast(`${successMsg} (${formatNumber(res.affected_count)} ürün etkilendi)`, 'success');
    await loadProducts();
  } catch (err) {
    showToast(err.message || 'Toplu işlem başarısız.', 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}

bulkApplyDiscountBtn.addEventListener('click', () => {
  const target = getBulkTargetPayload();
  if (!target) return;
  const val = bulkDiscountInput.value.trim();
  if (val === '' || Number.isNaN(Number(val)) || Number(val) < 0 || Number(val) > 100) {
    showToast('Lütfen 0 ile 100 arasında geçerli bir iskonto oranı girin.', 'error');
    return;
  }
  runBulkAction(
    bulkApplyDiscountBtn,
    { ...target, action: 'set_discount', discount_rate: Number(val) },
    `%${val} toplu iskonto uygulandı`
  );
});

bulkClearDiscountBtn.addEventListener('click', () => {
  const target = getBulkTargetPayload();
  if (!target) return;
  runBulkAction(
    bulkClearDiscountBtn,
    { ...target, action: 'set_discount', discount_rate: null },
    'Özel iskontolar temizlendi (kategori iskontosu geçerli)'
  );
});

bulkActivateBtn.addEventListener('click', () => {
  const target = getBulkTargetPayload();
  if (!target) return;
  runBulkAction(bulkActivateBtn, { ...target, action: 'set_active', is_active: 1 }, 'Ürünler aktif edildi');
});

bulkDeactivateBtn.addEventListener('click', () => {
  const target = getBulkTargetPayload();
  if (!target) return;
  runBulkAction(bulkDeactivateBtn, { ...target, action: 'set_active', is_active: 0 }, 'Ürünler pasife alındı');
});

// Yeni Ürün / Düzenle Modalı
document.getElementById('newProductBtn').addEventListener('click', () => openProductModal(null));

function openProductModal(item) {
  const isEdit = Boolean(item);
  const selectedSectorSet = new Set(item?.sector_ids || []);

  const catOptions = [
    '<option value="">Kategori seçin...</option>',
    ...state.categories.map(
      (c) => `<option value="${c.id}" ${item?.category_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`
    ),
  ].join('');

  const sectorChips = state.sectors
    .map(
      (s) => `
        <label class="sector-chip">
          <input type="checkbox" name="sector_ids" value="${s.id}" ${selectedSectorSet.has(s.id) ? 'checked' : ''} />
          <span>${esc(s.name)}</span>
        </label>
      `
    )
    .join('');

  const body = openModal(
    isEdit ? `Ürünü Düzenle — ${item.sku}` : 'Yeni Ürün Ekle',
    `
      <form id="productModalForm" class="form-grid form-grid--2">
        <div class="field">
          <label class="field__label" for="pm_name">Ürün Adı *</label>
          <input id="pm_name" name="name" type="text" class="input" value="${esc(item?.name || '')}" required />
        </div>

        <div class="field">
          <label class="field__label" for="pm_sku">SKU / Ürün Kodu</label>
          <input id="pm_sku" name="sku" type="text" class="input" value="${esc(item?.sku || '')}" placeholder="Boş bırakılırsa otomatik üretilir" />
        </div>

        <div class="field">
          <label class="field__label" for="pm_category">Kategori</label>
          <select id="pm_category" name="category_id" class="select">${catOptions}</select>
        </div>

        <div class="field">
          <label class="field__label" for="pm_specs">Ölçü ve Özellikler</label>
          <input id="pm_specs" name="specs" type="text" class="input" value="${esc(item?.specs || '')}" placeholder="Örn: 35x45x10 cm • 90 gr Tela" />
        </div>

        <div class="field">
          <label class="field__label" for="pm_price">Liste Fiyatı (TL)</label>
          <input id="pm_price" name="base_price" type="number" step="0.01" min="0" class="input" value="${esc(item?.base_price ?? 0)}" />
        </div>

        <div class="field">
          <label class="field__label" for="pm_discount">Özel İskonto (%)</label>
          <input id="pm_discount" name="discount_rate" type="number" step="0.5" min="0" max="100" class="input" value="${item?.discount_rate !== null && item?.discount_rate !== undefined ? esc(item.discount_rate) : ''}" placeholder="Boş = Kategori iskontosu" />
        </div>

        <div class="field">
          <label class="field__label" for="pm_stock">Stok Adedi</label>
          <input id="pm_stock" name="stock" type="number" min="0" class="input" value="${esc(item?.stock ?? 999)}" />
        </div>

        <div class="field">
          <label class="field__label">Yayın Durumu</label>
          <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
            <span class="switch">
              <input id="pm_active" name="is_active" type="checkbox" ${!isEdit || item.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </span>
            <span>Sitede Aktif Göster</span>
          </label>
        </div>

        <div class="field field--full">
          <label class="field__label">Ürün Görseli (R2 Depolama veya URL)</label>
          <div class="upload-field">
            <img id="pm_img_preview" class="upload-preview ${item?.image_url ? '' : 'is-hidden'}" src="${esc(item?.image_url || '')}" alt="Ürün önizleme" />
            <div class="upload-field__controls">
              <input id="pm_image_url" name="image_url" type="text" class="input" value="${esc(item?.image_url || '')}" placeholder="/media/uploads/... veya /assets/..." />
              <label class="btn btn--secondary btn--sm upload-btn" id="pm_upload_btn">
                <input type="file" id="pm_image_file" accept=".jpg,.jpeg,.png,.webp,.svg" hidden />
                <span class="btn__text">R2'ye Yükle</span>
              </label>
            </div>
          </div>
        </div>

        <div class="field field--full">
          <label class="field__label">Bağlı Sektörler (Çoklu Seçim)</label>
          <div class="sector-chips">${sectorChips || '<span class="cell-sub">Henüz sektör eklenmemiş.</span>'}</div>
        </div>

        <div class="field field--full">
          <label class="field__label" for="pm_desc">Ürün Açıklaması</label>
          <textarea id="pm_desc" name="description" rows="3" class="textarea">${esc(item?.description || '')}</textarea>
        </div>

        <div class="field--full modal-actions">
          <button type="button" class="btn btn--secondary" id="pm_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="pm_save">
            <span class="btn__text">${isEdit ? 'Değişiklikleri Kaydet' : 'Ürünü Oluştur'}</span>
          </button>
        </div>
      </form>
    `
  );

  bindImageUpload({
    fileInput: body.querySelector('#pm_image_file'),
    urlInput: body.querySelector('#pm_image_url'),
    previewImg: body.querySelector('#pm_img_preview'),
    uploadBtn: body.querySelector('#pm_upload_btn'),
  });

  body.querySelector('#pm_cancel').addEventListener('click', closeModal);

  const form = body.querySelector('#productModalForm');
  const saveBtn = body.querySelector('#pm_save');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawDiscount = body.querySelector('#pm_discount').value.trim();
    const sectorIds = Array.from(form.querySelectorAll('input[name="sector_ids"]:checked')).map((el) =>
      Number(el.value)
    );

    const payload = {
      name: body.querySelector('#pm_name').value.trim(),
      sku: body.querySelector('#pm_sku').value.trim() || undefined,
      category_id: body.querySelector('#pm_category').value
        ? Number(body.querySelector('#pm_category').value)
        : null,
      specs: body.querySelector('#pm_specs').value.trim(),
      base_price: Number(body.querySelector('#pm_price').value) || 0,
      discount_rate: rawDiscount === '' ? null : Number(rawDiscount),
      stock: Number(body.querySelector('#pm_stock').value) || 0,
      is_active: body.querySelector('#pm_active').checked ? 1 : 0,
      image_url: body.querySelector('#pm_image_url').value.trim(),
      description: body.querySelector('#pm_desc').value.trim(),
      sector_ids: sectorIds,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/products/${item.id}`, payload);
        showToast('Ürün güncellendi.', 'success');
      } else {
        await api.post('/api/admin/products', payload);
        showToast('Yeni ürün eklendi.', 'success');
      }
      closeModal();
      await loadSharedLookups();
      await loadProducts();
    } catch (err) {
      showToast(err.message || 'Ürün kaydedilemedi.', 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 3. KATEGORİ YÖNETİMİ
// =============================================================================
async function loadCategoriesTable() {
  const res = await api.get('/api/admin/categories');
  state.categories = res.categories || [];
  populateProductFilterSelects();

  const tbody = document.getElementById('categoriesTbody');
  if (!state.categories.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Henüz kategori eklenmemiş.</td></tr>';
    return;
  }

  tbody.innerHTML = state.categories
    .map((cat) => {
      const thumb = cat.image_url
        ? `<img src="${esc(cat.image_url)}" alt="" class="thumb-img" loading="lazy" />`
        : `<div class="thumb-placeholder">Yok</div>`;
      return `
        <tr>
          <td class="num">${formatNumber(cat.sort_order)}</td>
          <td class="col-thumb">${thumb}</td>
          <td>
            <span class="cell-title">${esc(cat.name)}</span>
            <span class="cell-sub">${esc(cat.slug)}</span>
          </td>
          <td class="num">${formatNumber(cat.active_product_count)} / ${formatNumber(cat.product_count)}</td>
          <td class="num"><span class="badge ${cat.discount_rate > 0 ? 'badge--warning' : 'badge--neutral'}">%${cat.discount_rate}</span></td>
          <td>
            <label class="switch">
              <input type="checkbox" class="cat-active-toggle" data-id="${cat.id}" ${cat.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </label>
          </td>
          <td class="col-actions">
            <div class="row-actions">
              <button type="button" class="icon-btn cat-edit-btn" data-id="${cat.id}" title="Düzenle">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="icon-btn icon-btn--danger cat-del-btn" data-id="${cat.id}" title="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('.cat-active-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/categories/${id}`, { is_active: nextVal });
        showToast(nextVal ? 'Kategori aktif edildi.' : 'Kategori pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  tbody.querySelectorAll('.cat-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = state.categories.find((c) => c.id === Number(btn.dataset.id));
      if (cat) openCategoryModal(cat);
    });
  });

  tbody.querySelectorAll('.cat-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const cat = state.categories.find((c) => c.id === Number(btn.dataset.id));
      if (!cat) return;
      const ok = await confirmAction(`"${cat.name}" kategorisini silmek istiyor musunuz? (İçindeki ürünler silinmez, kategorisiz kalır.)`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/categories/${cat.id}`);
        showToast('Kategori silindi.', 'success');
        await loadCategoriesTable();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

document.getElementById('newCategoryBtn').addEventListener('click', () => openCategoryModal(null));

function openCategoryModal(cat) {
  const isEdit = Boolean(cat);
  const body = openModal(
    isEdit ? `Kategoriyi Düzenle — ${cat.name}` : 'Yeni Kategori Ekle',
    `
      <form id="categoryModalForm" class="form-grid form-grid--2">
        <div class="field">
          <label class="field__label" for="cm_name">Kategori Adı *</label>
          <input id="cm_name" type="text" class="input" value="${esc(cat?.name || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="cm_slug">Slug (URL Anahtarı)</label>
          <input id="cm_slug" type="text" class="input" value="${esc(cat?.slug || '')}" placeholder="Otomatik oluşturulur" />
        </div>
        <div class="field">
          <label class="field__label" for="cm_discount">Kategori İskontosu (%)</label>
          <input id="cm_discount" type="number" step="0.5" min="0" max="100" class="input" value="${esc(cat?.discount_rate ?? 0)}" />
        </div>
        <div class="field">
          <label class="field__label" for="cm_sort">Sıralama</label>
          <input id="cm_sort" type="number" class="input" value="${esc(cat?.sort_order ?? 0)}" />
        </div>
        <div class="field field--full">
          <label class="field__label">Kategori Görseli</label>
          <div class="upload-field">
            <img id="cm_img_preview" class="upload-preview ${cat?.image_url ? '' : 'is-hidden'}" src="${esc(cat?.image_url || '')}" alt="Kategori görseli" />
            <div class="upload-field__controls">
              <input id="cm_image_url" type="text" class="input" value="${esc(cat?.image_url || '')}" placeholder="/media/uploads/..." />
              <label class="btn btn--secondary btn--sm upload-btn" id="cm_upload_btn">
                <input type="file" id="cm_image_file" accept=".jpg,.jpeg,.png,.webp,.svg" hidden />
                <span class="btn__text">R2'ye Yükle</span>
              </label>
            </div>
          </div>
        </div>
        <div class="field field--full">
          <label style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
            <span class="switch">
              <input id="cm_active" type="checkbox" ${!isEdit || cat.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </span>
            <span>Sitede Aktif Göster</span>
          </label>
        </div>
        <div class="field--full modal-actions">
          <button type="button" class="btn btn--secondary" id="cm_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="cm_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Kategori Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  bindImageUpload({
    fileInput: body.querySelector('#cm_image_file'),
    urlInput: body.querySelector('#cm_image_url'),
    previewImg: body.querySelector('#cm_img_preview'),
    uploadBtn: body.querySelector('#cm_upload_btn'),
  });

  body.querySelector('#cm_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#cm_save');

  body.querySelector('#categoryModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: body.querySelector('#cm_name').value.trim(),
      slug: body.querySelector('#cm_slug').value.trim() || undefined,
      discount_rate: Number(body.querySelector('#cm_discount').value) || 0,
      sort_order: Number(body.querySelector('#cm_sort').value) || 0,
      image_url: body.querySelector('#cm_image_url').value.trim(),
      is_active: body.querySelector('#cm_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/categories/${cat.id}`, payload);
        showToast('Kategori güncellendi.', 'success');
      } else {
        await api.post('/api/admin/categories', payload);
        showToast('Yeni kategori eklendi.', 'success');
      }
      closeModal();
      await loadCategoriesTable();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 4. SEKTÖR YÖNETİMİ
// =============================================================================
async function loadSectorsTable() {
  const res = await api.get('/api/admin/sectors');
  state.sectors = res.sectors || [];
  populateProductFilterSelects();

  const tbody = document.getElementById('sectorsTbody');
  if (!state.sectors.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="table-empty">Henüz sektör eklenmemiş.</td></tr>';
    return;
  }

  tbody.innerHTML = state.sectors
    .map(
      (sec) => `
        <tr>
          <td>
            <span class="cell-title">${esc(sec.name)}</span>
            <span class="cell-sub">${esc(sec.slug)}</span>
          </td>
          <td>${esc(sec.description || '—')}</td>
          <td class="num">${formatNumber(sec.product_count)}</td>
          <td>
            <label class="switch">
              <input type="checkbox" class="sec-active-toggle" data-id="${sec.id}" ${sec.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </label>
          </td>
          <td class="col-actions">
            <div class="row-actions">
              <button type="button" class="icon-btn sec-edit-btn" data-id="${sec.id}" title="Düzenle">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button type="button" class="icon-btn icon-btn--danger sec-del-btn" data-id="${sec.id}" title="Sil">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `
    )
    .join('');

  tbody.querySelectorAll('.sec-active-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/sectors/${id}`, { is_active: nextVal });
        showToast(nextVal ? 'Sektör aktif edildi.' : 'Sektör pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  tbody.querySelectorAll('.sec-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = state.sectors.find((s) => s.id === Number(btn.dataset.id));
      if (sec) openSectorModal(sec);
    });
  });

  tbody.querySelectorAll('.sec-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const sec = state.sectors.find((s) => s.id === Number(btn.dataset.id));
      if (!sec) return;
      const ok = await confirmAction(`"${sec.name}" sektörünü silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/sectors/${sec.id}`);
        showToast('Sektör silindi.', 'success');
        await loadSectorsTable();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

document.getElementById('newSectorBtn').addEventListener('click', () => openSectorModal(null));

function openSectorModal(sec) {
  const isEdit = Boolean(sec);
  const body = openModal(
    isEdit ? `Sektörü Düzenle — ${sec.name}` : 'Yeni Sektör Ekle',
    `
      <form id="sectorModalForm" class="form-stack">
        <div class="field">
          <label class="field__label" for="sm_name">Sektör Adı *</label>
          <input id="sm_name" type="text" class="input" value="${esc(sec?.name || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="sm_slug">Slug</label>
          <input id="sm_slug" type="text" class="input" value="${esc(sec?.slug || '')}" placeholder="Otomatik oluşturulur" />
        </div>
        <div class="field">
          <label class="field__label" for="sm_desc">Açıklama</label>
          <textarea id="sm_desc" rows="3" class="textarea">${esc(sec?.description || '')}</textarea>
        </div>
        <div class="field">
          <label style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
            <span class="switch">
              <input id="sm_active" type="checkbox" ${!isEdit || sec.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </span>
            <span>Sitede Aktif Göster</span>
          </label>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="sm_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="sm_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Sektör Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  body.querySelector('#sm_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#sm_save');

  body.querySelector('#sectorModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: body.querySelector('#sm_name').value.trim(),
      slug: body.querySelector('#sm_slug').value.trim() || undefined,
      description: body.querySelector('#sm_desc').value.trim(),
      is_active: body.querySelector('#sm_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/sectors/${sec.id}`, payload);
        showToast('Sektör güncellendi.', 'success');
      } else {
        await api.post('/api/admin/sectors', payload);
        showToast('Yeni sektör eklendi.', 'success');
      }
      closeModal();
      await loadSectorsTable();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 5. REFERANSLAR YÖNETİMİ
// =============================================================================
async function loadReferencesGrid() {
  const res = await api.get('/api/admin/references');
  state.references = res.references || [];

  const grid = document.getElementById('referencesGrid');
  if (!state.references.length) {
    grid.innerHTML = '<div class="table-empty">Henüz referans eklenmemiş.</div>';
    return;
  }

  grid.innerHTML = state.references
    .map(
      (ref) => `
        <article class="ref-admin-card">
          ${ref.logo_url ? `<img src="${esc(ref.logo_url)}" alt="" class="ref-admin-card__wm" loading="lazy" />` : ''}
          <div class="ref-admin-card__body">
            <div class="ref-admin-card__head">
              <span class="badge badge--neutral">Sıra #${formatNumber(ref.sort_order)}</span>
              <span class="badge ${ref.is_active ? 'badge--success' : 'badge--danger'}">${ref.is_active ? 'Aktif' : 'Pasif'}</span>
            </div>
            <h3 class="ref-admin-card__title">${esc(ref.company_name)}</h3>
            <p class="ref-admin-card__desc">${esc(ref.description || 'Açıklama girilmemiş.')}</p>
          </div>
          <div class="ref-admin-card__foot">
            <label class="switch" title="Aktif / Pasif">
              <input type="checkbox" class="ref-active-toggle" data-id="${ref.id}" ${ref.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </label>
            <div class="row-actions">
              <button type="button" class="btn btn--secondary btn--sm ref-edit-btn" data-id="${ref.id}">Düzenle</button>
              <button type="button" class="btn btn--danger-soft btn--sm ref-del-btn" data-id="${ref.id}">Sil</button>
            </div>
          </div>
        </article>
      `
    )
    .join('');

  grid.querySelectorAll('.ref-active-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/references/${id}`, { is_active: nextVal });
        showToast(nextVal ? 'Referans aktif edildi.' : 'Referans pasife alındı.', 'success');
        await loadReferencesGrid();
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  grid.querySelectorAll('.ref-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ref = state.references.find((r) => r.id === Number(btn.dataset.id));
      if (ref) openReferenceModal(ref);
    });
  });

  grid.querySelectorAll('.ref-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ref = state.references.find((r) => r.id === Number(btn.dataset.id));
      if (!ref) return;
      const ok = await confirmAction(`"${ref.company_name}" referansını silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/references/${ref.id}`);
        showToast('Referans silindi.', 'success');
        await loadReferencesGrid();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

document.getElementById('newReferenceBtn').addEventListener('click', () => openReferenceModal(null));

function openReferenceModal(ref) {
  const isEdit = Boolean(ref);
  const body = openModal(
    isEdit ? `Referansı Düzenle — ${ref.company_name}` : 'Yeni Referans Ekle',
    `
      <form id="refModalForm" class="form-stack">
        <div class="field">
          <label class="field__label" for="rm_company">Firma / Kurum Adı *</label>
          <input id="rm_company" type="text" class="input" value="${esc(ref?.company_name || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="rm_desc">Proje / Çalışma Açıklaması</label>
          <textarea id="rm_desc" rows="3" class="textarea">${esc(ref?.description || '')}</textarea>
        </div>
        <div class="field">
          <label class="field__label">Firma Logosu (Kart sağında şeffaf filigran olarak görünür)</label>
          <div class="upload-field">
            <img id="rm_logo_preview" class="upload-preview ${ref?.logo_url ? '' : 'is-hidden'}" src="${esc(ref?.logo_url || '')}" alt="Logo önizleme" />
            <div class="upload-field__controls">
              <input id="rm_logo_url" type="text" class="input" value="${esc(ref?.logo_url || '')}" placeholder="/media/uploads/..." />
              <label class="btn btn--secondary btn--sm upload-btn" id="rm_upload_btn">
                <input type="file" id="rm_logo_file" accept=".jpg,.jpeg,.png,.webp,.svg" hidden />
                <span class="btn__text">R2'ye Yükle</span>
              </label>
            </div>
          </div>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="rm_sort">Sıralama</label>
            <input id="rm_sort" type="number" class="input" value="${esc(ref?.sort_order ?? state.references.length + 1)}" />
          </div>
          <div class="field">
            <label class="field__label">Durum</label>
            <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
              <span class="switch">
                <input id="rm_active" type="checkbox" ${!isEdit || ref.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Göster</span>
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="rm_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="rm_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Referans Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  bindImageUpload({
    fileInput: body.querySelector('#rm_logo_file'),
    urlInput: body.querySelector('#rm_logo_url'),
    previewImg: body.querySelector('#rm_logo_preview'),
    uploadBtn: body.querySelector('#rm_upload_btn'),
  });

  body.querySelector('#rm_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#rm_save');

  body.querySelector('#refModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      company_name: body.querySelector('#rm_company').value.trim(),
      description: body.querySelector('#rm_desc').value.trim(),
      logo_url: body.querySelector('#rm_logo_url').value.trim(),
      sort_order: Number(body.querySelector('#rm_sort').value) || 0,
      is_active: body.querySelector('#rm_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/references/${ref.id}`, payload);
        showToast('Referans güncellendi.', 'success');
      } else {
        await api.post('/api/admin/references', payload);
        showToast('Yeni referans eklendi.', 'success');
      }
      closeModal();
      await loadReferencesGrid();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 8. SİTE AYARLARI (3 ALT SEKME: İletişim & WhatsApp | Menü & Footer | Genel & SEO)
// =============================================================================
const SETTING_FIELDS = [
  'firma_adi',
  'firma_yetkili',
  'telefon',
  'whatsapp',
  'whatsapp_template',
  'email',
  'calisma_saatleri',
  'adres',
  'instagram',
  'social_facebook',
  'social_linkedin',
  'social_youtube',
  'duyuru_metni',
  'duyuru_link',
  'footer_aciklama',
  'slogan',
  'footer_copyright',
  'seo_title',
  'seo_description',
  'xml_feed_url',
];

const settingsForm = document.getElementById('settingsForm');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

document.querySelectorAll('#settingsSubtabsBar [data-settings-subtab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.settingsSubtab;
    document.querySelectorAll('#settingsSubtabsBar [data-settings-subtab]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.settingsSubtab === target);
    });
    document.querySelectorAll('[data-settings-panel]').forEach((panel) => {
      panel.classList.toggle('is-hidden', panel.dataset.settingsPanel !== target);
    });
  });
});

async function loadSettingsForm() {
  const res = await api.get('/api/admin/settings');
  state.settings = res.settings || {};

  for (const key of SETTING_FIELDS) {
    const el = document.getElementById(`set_${key}`);
    if (el) {
      el.value = state.settings[key] || '';
    }
  }

  const duyuruToggle = document.getElementById('set_duyuru_aktif');
  if (duyuruToggle) {
    duyuruToggle.checked = state.settings.duyuru_aktif === '1' || state.settings.duyuru_aktif === 'true';
  }
}

settingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {};
  for (const key of SETTING_FIELDS) {
    const el = document.getElementById(`set_${key}`);
    if (el) payload[key] = el.value.trim();
  }
  const duyuruToggle = document.getElementById('set_duyuru_aktif');
  if (duyuruToggle) {
    payload.duyuru_aktif = duyuruToggle.checked ? '1' : '0';
  }

  setButtonLoading(saveSettingsBtn, true, 'Kaydediliyor...');
  try {
    await api.put('/api/admin/settings', { settings: payload });
    showToast('Site ayarları başarıyla kaydedildi.', 'success');
  } catch (err) {
    showToast(err.message || 'Ayarlar kaydedilemedi.', 'error');
  } finally {
    setButtonLoading(saveSettingsBtn, false);
  }
});

// -----------------------------------------------------------------------------
// Başlat
// -----------------------------------------------------------------------------
checkSessionAndBoot();
