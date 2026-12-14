/**
 * Nova Pak Admin Panel — Kurumsal Yönetim Modülü (6 Alt Sekme)
 *   1. Firma Profili
 *   2. Yönetim ve Ekibimiz
 *   3. Grup Şirketleri
 *   4. Misyon ve Vizyonu
 *   5. Sponsorluklar ve Ödüller
 *   6. Sıkça Sorulan Sorular (S.S.S.)
 */

import { api } from './api.js';
import {
  bindImageUpload,
  closeModal,
  confirmAction,
  esc,
  formatNumber,
  openModal,
  setButtonLoading,
  showToast,
} from './ui.js';

const corpState = {
  activeSubtab: 'firma-profili',
  pages: {},
  pagesList: [],
  team: [],
  companies: [],
  awards: [],
  faqs: [],
};

function getPage(key) {
  return (
    corpState.pages[key] || {
      page_key: key,
      button_label: key,
      page_type: 'custom',
      is_active: 1,
      sort_order: 0,
      hero_tag: '',
      hero_title: '',
      hero_desc: '',
      section_tag: '',
      section_title: '',
      section_intro: '',
      body_content: '',
      cards: [],
      content: {},
    }
  );
}

function renderButtonsManager() {
  const host = document.getElementById('corpButtonsManager');
  if (!host) return;

  const rowsHtml = corpState.pagesList.length
    ? corpState.pagesList
        .map((p) => {
          const isBuiltin = p.page_type === 'builtin';
          const isSelected = corpState.activeSubtab === p.page_key;
          return `
            <tr class="${isSelected ? 'is-selected-row' : ''}">
              <td class="num">
                <input
                  type="number"
                  class="input corp-inline-order"
                  data-order-key="${esc(p.page_key)}"
                  value="${esc(p.sort_order)}"
                  aria-label="${esc(p.button_label)} sıra"
                />
              </td>
              <td>
                <span class="cell-title">${esc(p.button_label)}</span>
                <span class="cell-sub">
                  <a href="${esc(p.url)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;">${esc(p.url)}</a>
                </span>
              </td>
              <td>
                <span class="badge ${isBuiltin ? 'badge--neutral' : 'badge--info'}">
                  ${isBuiltin ? 'Yerleşik' : 'Özel Sayfa'}
                </span>
              </td>
              <td>
                <label class="switch" title="${p.is_active ? 'Aktif (Sitede Görünür)' : 'Pasif (Gizli)'}">
                  <input type="checkbox" class="corp-page-active-toggle" data-key="${esc(p.page_key)}" ${p.is_active ? 'checked' : ''} />
                  <span class="switch__slider"></span>
                </label>
              </td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="btn btn--secondary btn--sm corp-page-open-editor" data-key="${esc(p.page_key)}">
                    İçerik
                  </button>
                  <button type="button" class="icon-btn corp-page-edit-btn" data-key="${esc(p.page_key)}" title="Buton Adı / Sıra Düzenle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  ${
                    isBuiltin
                      ? `<button type="button" class="icon-btn" disabled title="Yerleşik sayfalar silinemez; pasife alabilirsiniz" style="opacity:0.35;cursor:not-allowed;">
                           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                         </button>`
                      : `<button type="button" class="icon-btn icon-btn--danger corp-page-del-btn" data-key="${esc(p.page_key)}" title="Özel Sayfayı Sil">
                           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                         </button>`
                  }
                </div>
              </td>
            </tr>
          `;
        })
        .join('')
    : '<tr><td colspan="5" class="table-empty">Kurumsal sayfa bulunamadı.</td></tr>';

  host.innerHTML = `
    <div class="panel corp-buttons-panel">
      <div class="panel__header">
        <div>
          <h2 class="panel__title">Kurumsal Butonlar &amp; Sayfalar</h2>
          <p class="panel__desc">
            Üst menü, footer ve kurumsal geçiş çubuğundaki butonları sıralayın, adını değiştirin, gizleyin veya yeni özel kurumsal sayfa ekleyin.
          </p>
        </div>
        <button type="button" id="newCorpPageBtn" class="btn btn--primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span class="btn__text">Yeni Kurumsal Buton Ekle</span>
        </button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="num" style="width:90px;">Sıra</th>
              <th>Buton Adı &amp; Bağlantı</th>
              <th>Tür</th>
              <th>Aktif</th>
              <th class="col-actions">İşlem</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;

  host.querySelector('#newCorpPageBtn')?.addEventListener('click', () => openCorporatePageModal(null));

  host.querySelectorAll('.corp-inline-order').forEach((input) => {
    input.addEventListener('change', async () => {
      const key = input.dataset.orderKey;
      const nextOrder = Number(input.value);
      if (!Number.isFinite(nextOrder)) return;
      input.disabled = true;
      try {
        await api.put(`/api/admin/corporate/pages/${encodeURIComponent(key)}`, { sort_order: nextOrder });
        showToast('Buton sırası güncellendi.', 'success');
        await refreshPagesOnly();
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        input.disabled = false;
      }
    });
  });

  host.querySelectorAll('.corp-page-active-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const key = toggle.dataset.key;
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/corporate/pages/${encodeURIComponent(key)}`, { is_active: nextVal });
        showToast(nextVal ? 'Buton sitede görünür yapıldı.' : 'Buton siteden gizlendi.', 'success');
        await refreshPagesOnly();
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  host.querySelectorAll('.corp-page-open-editor').forEach((btn) => {
    btn.addEventListener('click', () => {
      corpState.activeSubtab = btn.dataset.key;
      renderButtonsManager();
      renderSubtabNav();
      renderActiveSubtab();
      document.getElementById('corpSubtabsBar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  host.querySelectorAll('.corp-page-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = corpState.pages[btn.dataset.key];
      if (p) openCorporatePageModal(p);
    });
  });

  host.querySelectorAll('.corp-page-del-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.dataset.key;
      const p = corpState.pages[key];
      if (!p) return;
      const ok = await confirmAction(`"${p.button_label}" özel kurumsal sayfasını kalıcı olarak silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/corporate/pages/${encodeURIComponent(key)}`);
        showToast('Özel kurumsal sayfa silindi.', 'success');
        if (corpState.activeSubtab === key) {
          corpState.activeSubtab = 'firma-profili';
        }
        await refreshPagesOnly();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderSubtabNav() {
  const bar = document.getElementById('corpSubtabsBar');
  if (!bar) return;

  bar.innerHTML = corpState.pagesList
    .map((p) => {
      const classes = ['subtab-btn'];
      if (p.page_key === corpState.activeSubtab) classes.push('is-active');
      if (!p.is_active) classes.push('subtab-btn--passive');
      if (p.page_type === 'custom') classes.push('subtab-btn--custom');
      return `<button type="button" class="${classes.join(' ')}" data-subtab="${esc(p.page_key)}">${esc(p.button_label)}</button>`;
    })
    .join('');

  bar.querySelectorAll('.subtab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      corpState.activeSubtab = btn.dataset.subtab;
      renderButtonsManager();
      renderSubtabNav();
      renderActiveSubtab();
    });
  });
}

async function refreshPagesOnly() {
  const pagesRes = await api.get('/api/admin/corporate/pages');
  corpState.pages = pagesRes.pages || {};
  corpState.pagesList = pagesRes.pages_list || Object.values(corpState.pages);
  if (!corpState.pages[corpState.activeSubtab] && corpState.pagesList.length > 0) {
    corpState.activeSubtab = corpState.pagesList[0].page_key;
  }
  renderButtonsManager();
  renderSubtabNav();
  renderActiveSubtab();
}

function openCorporatePageModal(page) {
  const isEdit = Boolean(page);
  const isBuiltin = page?.page_type === 'builtin';
  const nextOrder = corpState.pagesList.reduce((m, x) => Math.max(m, Number(x.sort_order || 0)), 0) + 1;

  const body = openModal(
    isEdit ? `Buton Ayarı — ${page.button_label}` : 'Yeni Kurumsal Buton & Sayfa Ekle',
    `
      <form id="corpPageCreateModalForm" class="form-stack">
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="cp_label">Buton Metni *</label>
            <input id="cp_label" type="text" class="input" value="${esc(page?.button_label || '')}" placeholder="örn: Kalite Politikamız" required />
          </div>
          <div class="field">
            <label class="field__label" for="cp_slug">URL Slug ${isEdit ? '(Sabit)' : '(Boş bırakılırsa otomatik)'}</label>
            <input id="cp_slug" type="text" class="input" value="${esc(page?.page_key || '')}" placeholder="kalite-politikamiz" ${isEdit ? 'disabled' : ''} />
          </div>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="cp_sort">Sıralama</label>
            <input id="cp_sort" type="number" class="input" value="${esc(page?.sort_order ?? nextOrder)}" />
          </div>
          <div class="field">
            <label class="field__label">Durum</label>
            <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
              <span class="switch">
                <input id="cp_active" type="checkbox" ${!isEdit || page.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Göster</span>
            </label>
          </div>
        </div>
        ${
          !isEdit
            ? `
              <div class="form-grid form-grid--2" style="padding:0;">
                <div class="field">
                  <label class="field__label" for="cp_hero_tag">Hero Üst Etiket</label>
                  <input id="cp_hero_tag" type="text" class="input" placeholder="örn: Kurumsal • Kalite Güvence" />
                </div>
                <div class="field">
                  <label class="field__label" for="cp_hero_title">Sayfa Ana Başlığı</label>
                  <input id="cp_hero_title" type="text" class="input" placeholder="örn: Kalite Politikamız" />
                </div>
              </div>
              <div class="field">
                <label class="field__label" for="cp_hero_desc">Hero Kısa Açıklaması</label>
                <textarea id="cp_hero_desc" rows="2" class="textarea" placeholder="Üst koyu banner alanında görünecek özet..."></textarea>
              </div>
              <div class="field">
                <label class="field__label" for="cp_body">Sayfa İçerik Paragrafları (Paragraflar arası boş satır bırakın)</label>
                <textarea id="cp_body" rows="4" class="textarea" placeholder="Detaylı sayfa metnini buraya yazın. Kaydettikten sonra alt sekmeden bilgi kartları da ekleyebilirsiniz."></textarea>
              </div>
            `
            : `<p class="panel__desc" style="margin:0;">${
                isBuiltin
                  ? 'Bu yerleşik bir kurumsal sayfadır; buton adını, sırasını ve sitede görünürlüğünü buradan değiştirebilirsiniz.'
                  : 'Sayfa metinlerini ve bilgi kartlarını alttaki özel sayfa editöründen düzenleyebilirsiniz.'
              }</p>`
        }
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="cp_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="cp_save">
            <span class="btn__text">${isEdit ? 'Güncelle' : 'Buton & Sayfa Oluştur'}</span>
          </button>
        </div>
      </form>
    `
  );

  body.querySelector('#cp_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#cp_save');

  body.querySelector('#corpPageCreateModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        const payload = {
          button_label: body.querySelector('#cp_label').value.trim(),
          sort_order: Number(body.querySelector('#cp_sort').value) || 0,
          is_active: body.querySelector('#cp_active').checked ? 1 : 0,
        };
        await api.put(`/api/admin/corporate/pages/${encodeURIComponent(page.page_key)}`, payload);
        showToast('Kurumsal buton ayarları güncellendi.', 'success');
        closeModal();
        await refreshPagesOnly();
      } else {
        const label = body.querySelector('#cp_label').value.trim();
        const payload = {
          button_label: label,
          page_key: body.querySelector('#cp_slug').value.trim() || undefined,
          sort_order: Number(body.querySelector('#cp_sort').value) || nextOrder,
          is_active: body.querySelector('#cp_active').checked ? 1 : 0,
          hero_tag: body.querySelector('#cp_hero_tag').value.trim(),
          hero_title: body.querySelector('#cp_hero_title').value.trim() || label,
          hero_desc: body.querySelector('#cp_hero_desc').value.trim(),
          section_tag: label,
          section_title: body.querySelector('#cp_hero_title').value.trim() || label,
          body_content: body.querySelector('#cp_body').value.trim(),
          cards: [],
        };
        const res = await api.post('/api/admin/corporate/pages', payload);
        showToast('Yeni kurumsal buton ve sayfa oluşturuldu.', 'success');
        closeModal();
        if (res.page?.page_key) {
          corpState.activeSubtab = res.page.page_key;
        }
        await refreshPagesOnly();
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

export async function loadCorporateTab(preferredSubtab) {
  if (preferredSubtab) {
    corpState.activeSubtab = preferredSubtab;
  }

  const container = document.getElementById('corpSubtabContent');
  if (container) {
    container.innerHTML = '<div class="panel"><div class="table-empty">Kurumsal veriler yükleniyor...</div></div>';
  }

  const [pagesRes, teamRes, compRes, awardRes, faqRes] = await Promise.all([
    api.get('/api/admin/corporate/pages'),
    api.get('/api/admin/corporate/team'),
    api.get('/api/admin/corporate/companies'),
    api.get('/api/admin/corporate/awards'),
    api.get('/api/admin/corporate/faqs'),
  ]);

  corpState.pages = pagesRes.pages || {};
  corpState.pagesList = pagesRes.pages_list || Object.values(corpState.pages);
  corpState.team = teamRes.items || [];
  corpState.companies = compRes.items || [];
  corpState.awards = awardRes.items || [];
  corpState.faqs = faqRes.items || [];

  if (!corpState.pages[corpState.activeSubtab] && corpState.pagesList.length > 0) {
    corpState.activeSubtab = corpState.pagesList[0].page_key;
  }

  renderButtonsManager();
  renderSubtabNav();
  renderActiveSubtab();
}

function renderActiveSubtab() {
  const container = document.getElementById('corpSubtabContent');
  if (!container) return;

  switch (corpState.activeSubtab) {
    case 'firma-profili':
      renderFirmaProfili(container);
      break;
    case 'yonetim-ve-ekibimiz':
      renderTeamSubtab(container);
      break;
    case 'grup-sirketleri':
      renderCompaniesSubtab(container);
      break;
    case 'misyon-ve-vizyon':
      renderMisyonVizyon(container);
      break;
    case 'sponsorluklar-ve-oduller':
      renderAwardsSubtab(container);
      break;
    case 'sss':
      renderFaqsSubtab(container);
      break;
    default:
      renderCustomPageEditor(container, corpState.activeSubtab);
  }
}

// =============================================================================
// ÖZEL KURUMSAL SAYFA EDİTÖRÜ (page_type === 'custom')
// =============================================================================
function renderCustomPageEditor(container, pageKey) {
  const p = getPage(pageKey);
  const cards = Array.isArray(p.cards) ? p.cards : [];

  const cardsHtml = cards
    .map(
      (card) => `
        <div class="repeater-card" data-custom-card-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet (Opsiyonel)</label>
              <input type="text" class="input" data-cc-badge value="${esc(card.badge || '')}" placeholder="örn: 01 • Standart" />
            </div>
            <div class="field">
              <label class="field__label">Kart Başlığı</label>
              <input type="text" class="input" data-cc-title value="${esc(card.title || '')}" placeholder="Bilgi kartı başlığı" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-cc-desc>${esc(card.desc || '')}</textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Kartı Kaldır</button>
          </div>
        </div>
      `
    )
    .join('');

  container.innerHTML = `
    <form id="customCorpPageForm" class="settings-layout">
      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Özel Sayfa — ${esc(p.button_label)}</h2>
            <p class="panel__desc">
              Canlı adres: <a href="${esc(p.url || `/kurumsal/${p.page_key}`)}" target="_blank" rel="noopener" style="text-decoration:underline;">${esc(p.url || `/kurumsal/${p.page_key}`)}</a>
            </p>
          </div>
          <button type="button" id="deleteCustomPageInlineBtn" class="btn btn--danger-soft btn--sm">Sayfayı Sil</button>
        </div>

        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label">Buton Metni *</label>
            <input name="button_label" type="text" class="input" value="${esc(p.button_label)}" required />
          </div>
          <div class="field">
            <label class="field__label">Sıralama</label>
            <input name="sort_order" type="number" class="input" value="${esc(p.sort_order)}" />
          </div>
          <div class="field">
            <label class="field__label">Hero Üst Etiket</label>
            <input name="hero_tag" type="text" class="input" value="${esc(p.hero_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Hero Ana Başlık</label>
            <input name="hero_title" type="text" class="input" value="${esc(p.hero_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Hero Açıklama</label>
            <textarea name="hero_desc" rows="2" class="textarea">${esc(p.hero_desc)}</textarea>
          </div>
          <div class="field">
            <label class="field__label">Bölüm Üst Etiket</label>
            <input name="section_tag" type="text" class="input" value="${esc(p.section_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Bölüm Ana Başlık</label>
            <input name="section_title" type="text" class="input" value="${esc(p.section_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Sayfa İçerik Paragrafları (Paragraflar arası boş satır bırakın)</label>
            <textarea name="body_content" rows="6" class="textarea">${esc(p.body_content || p.section_intro || '')}</textarea>
          </div>
          <div class="field field--full">
            <label style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
              <span class="switch">
                <input name="is_active" type="checkbox" ${p.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Aktif Göster (Menü, Footer ve Kurumsal Buton Çubuğunda)</span>
            </label>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Opsiyonel Bilgi Kartları</h2>
            <p class="panel__desc">Sayfa içeriğinin altında 3'lü/2'li kurumsal kart gridi olarak gösterilir.</p>
          </div>
          <button type="button" id="addCustomCardBtn" class="btn btn--secondary btn--sm">+ Bilgi Kartı Ekle</button>
        </div>
        <div id="customCardsList" class="repeater-list">
          ${cardsHtml || '<div class="table-empty" data-empty-cards>Henüz bilgi kartı eklenmedi. İsterseniz yukarıdan ekleyebilirsiniz.</div>'}
        </div>
      </div>

      <div class="settings-footer">
        <button type="submit" id="saveCustomCorpPageBtn" class="btn btn--primary btn--lg">
          <span class="btn__text">Özel Sayfayı Kaydet</span>
        </button>
      </div>
    </form>
  `;

  const cardsList = container.querySelector('#customCardsList');
  const wireRemovers = () => {
    cardsList.querySelectorAll('[data-remove-row]').forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', () => {
        btn.closest('[data-custom-card-row]')?.remove();
      });
    });
  };
  wireRemovers();

  container.querySelector('#addCustomCardBtn').addEventListener('click', () => {
    cardsList.querySelector('[data-empty-cards]')?.remove();
    cardsList.insertAdjacentHTML(
      'beforeend',
      `
        <div class="repeater-card" data-custom-card-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet (Opsiyonel)</label>
              <input type="text" class="input" data-cc-badge placeholder="örn: 01 • Standart" />
            </div>
            <div class="field">
              <label class="field__label">Kart Başlığı</label>
              <input type="text" class="input" data-cc-title placeholder="Bilgi kartı başlığı" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-cc-desc></textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Kartı Kaldır</button>
          </div>
        </div>
      `
    );
    wireRemovers();
  });

  container.querySelector('#deleteCustomPageInlineBtn').addEventListener('click', async () => {
    const ok = await confirmAction(`"${p.button_label}" özel sayfasını silmek istiyor musunuz?`);
    if (!ok) return;
    try {
      await api.del(`/api/admin/corporate/pages/${encodeURIComponent(pageKey)}`);
      showToast('Özel kurumsal sayfa silindi.', 'success');
      corpState.activeSubtab = 'firma-profili';
      await refreshPagesOnly();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  const form = container.querySelector('#customCorpPageForm');
  const saveBtn = container.querySelector('#saveCustomCorpPageBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nextCards = Array.from(cardsList.querySelectorAll('[data-custom-card-row]'))
      .map((row) => ({
        badge: row.querySelector('[data-cc-badge]').value.trim(),
        title: row.querySelector('[data-cc-title]').value.trim(),
        desc: row.querySelector('[data-cc-desc]').value.trim(),
      }))
      .filter((c) => c.title || c.desc);

    const payload = {
      button_label: String(fd.get('button_label') || '').trim(),
      sort_order: Number(fd.get('sort_order')) || 0,
      is_active: form.querySelector('input[name="is_active"]').checked ? 1 : 0,
      hero_tag: String(fd.get('hero_tag') || '').trim(),
      hero_title: String(fd.get('hero_title') || '').trim(),
      hero_desc: String(fd.get('hero_desc') || '').trim(),
      section_tag: String(fd.get('section_tag') || '').trim(),
      section_title: String(fd.get('section_title') || '').trim(),
      body_content: String(fd.get('body_content') || '').trim(),
      cards: nextCards,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      await api.put(`/api/admin/corporate/pages/${encodeURIComponent(pageKey)}`, payload);
      showToast('Özel kurumsal sayfa kaydedildi.', 'success');
      await refreshPagesOnly();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// ORTAK: SAYFA ÜST BAŞLIK & GİRİŞ METNİ DÜZENLEME PANELİ (4 LİSTE SAYFASI İÇİN)
// =============================================================================
function renderPageHeaderEditorHtml(pageKey, pageLabel) {
  const p = getPage(pageKey);
  return `
    <details class="corp-meta-details">
      <summary class="corp-meta-details__summary">
        <span>Sayfa Başlık ve Giriş Metinlerini Düzenle (${esc(pageLabel)})</span>
        <span class="badge badge--neutral">Hero &amp; Giriş</span>
      </summary>
      <form id="corpPageMetaForm" class="corp-meta-details__body">
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label">Hero Üst Etiket</label>
            <input name="hero_tag" type="text" class="input" value="${esc(p.hero_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Hero Başlık</label>
            <input name="hero_title" type="text" class="input" value="${esc(p.hero_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Hero Açıklama</label>
            <textarea name="hero_desc" rows="2" class="textarea">${esc(p.hero_desc)}</textarea>
          </div>
          <div class="field">
            <label class="field__label">Bölüm Üst Etiket</label>
            <input name="section_tag" type="text" class="input" value="${esc(p.section_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Bölüm Ana Başlık</label>
            <input name="section_title" type="text" class="input" value="${esc(p.section_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Bölüm Giriş Paragrafı</label>
            <textarea name="section_intro" rows="2" class="textarea">${esc(p.section_intro)}</textarea>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:14px;">
          <button type="submit" id="saveCorpPageMetaBtn" class="btn btn--secondary btn--sm">
            <span class="btn__text">Sayfa Başlıklarını Kaydet</span>
          </button>
        </div>
      </form>
    </details>
  `;
}

function bindPageHeaderEditor(container, pageKey) {
  const form = container.querySelector('#corpPageMetaForm');
  if (!form) return;
  const btn = form.querySelector('#saveCorpPageMetaBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      hero_tag: String(fd.get('hero_tag') || '').trim(),
      hero_title: String(fd.get('hero_title') || '').trim(),
      hero_desc: String(fd.get('hero_desc') || '').trim(),
      section_tag: String(fd.get('section_tag') || '').trim(),
      section_title: String(fd.get('section_title') || '').trim(),
      section_intro: String(fd.get('section_intro') || '').trim(),
    };
    setButtonLoading(btn, true, 'Kaydediliyor...');
    try {
      const res = await api.put(`/api/admin/corporate/pages/${pageKey}`, payload);
      corpState.pages[pageKey] = res.page;
      showToast('Sayfa başlık ve giriş metinleri güncellendi.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  });
}

// =============================================================================
// 1. ALT SEKME: FİRMA PROFİLİ
// =============================================================================
function renderFirmaProfili(container) {
  const p = getPage('firma-profili');
  const content = p.content || {};
  const stats = Array.isArray(content.stats) ? content.stats : [];
  const highlights = Array.isArray(content.highlights) ? content.highlights : [];

  const statRowsHtml = (stats.length ? stats : [{ deger: '', etiket: '' }])
    .map(
      (s, i) => `
        <div class="repeater-row" data-stat-row>
          <input type="text" class="input" data-stat-val placeholder="Değer (örn: Yüksek Hız)" value="${esc(s.deger || '')}" />
          <input type="text" class="input" data-stat-lbl placeholder="Açıklama etiketi" value="${esc(s.etiket || '')}" />
          <button type="button" class="icon-btn icon-btn--danger" data-remove-row title="Kaldır" ${i === 0 && stats.length <= 1 ? 'disabled' : ''}>&times;</button>
        </div>
      `
    )
    .join('');

  const highlightRowsHtml = (highlights.length ? highlights : [{ badge: '', title: '', desc: '' }])
    .map(
      (h) => `
        <div class="repeater-card" data-hl-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet</label>
              <input type="text" class="input" data-hl-badge placeholder="örn: Entegre Tesis" value="${esc(h.badge || '')}" />
            </div>
            <div class="field">
              <label class="field__label">Kart Başlığı</label>
              <input type="text" class="input" data-hl-title placeholder="Kart başlığı" value="${esc(h.title || '')}" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-hl-desc>${esc(h.desc || '')}</textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Kartı Kaldır</button>
          </div>
        </div>
      `
    )
    .join('');

  container.innerHTML = `
    <form id="firmaProfiliForm" class="settings-layout">
      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Firma Profili — Hero &amp; Ana İçerik</h2>
            <p class="panel__desc">firma-profili.html ve kurumsal.html sayfasındaki ana tanıtım metinleri.</p>
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label">Hero Üst Etiket</label>
            <input name="hero_tag" type="text" class="input" value="${esc(p.hero_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Hero Başlık</label>
            <input name="hero_title" type="text" class="input" value="${esc(p.hero_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Hero Açıklama</label>
            <textarea name="hero_desc" rows="2" class="textarea">${esc(p.hero_desc)}</textarea>
          </div>
          <div class="field">
            <label class="field__label">Bölüm Üst Etiket</label>
            <input name="section_tag" type="text" class="input" value="${esc(p.section_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Bölüm Ana Başlık</label>
            <input name="section_title" type="text" class="input" value="${esc(p.section_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Firma Profili Paragrafları (Paragraflar arası boş satır bırakın)</label>
            <textarea name="section_intro" rows="6" class="textarea">${esc(p.section_intro)}</textarea>
          </div>
          <div class="field field--full">
            <label class="field__label">Fabrika / Kurumsal Görsel URL</label>
            <div class="upload-field">
              <img id="fp_img_preview" class="upload-preview ${content.image_url ? '' : 'is-hidden'}" src="${esc(content.image_url || '')}" alt="Önizleme" />
              <div class="upload-field__controls">
                <input id="fp_img_url" name="image_url" type="text" class="input" value="${esc(content.image_url || '')}" placeholder="/assets/uploads/... veya https://..." />
                <label class="btn btn--secondary btn--sm upload-btn" id="fp_upload_btn">
                  <input type="file" id="fp_img_file" accept=".jpg,.jpeg,.png,.webp,.svg" hidden />
                  <span class="btn__text">R2'ye Yükle</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Öne Çıkan İstatistik Kutuları</h2>
            <p class="panel__desc">Sağ sütundaki 4 özet kutu (örn: Yüksek Hız, Geniş Dağıtım, Özel İmalat, Doğa Dostu).</p>
          </div>
          <button type="button" id="fpAddStatBtn" class="btn btn--secondary btn--sm">+ İstatistik Ekle</button>
        </div>
        <div id="fpStatsList" class="repeater-list">${statRowsHtml}</div>
      </div>

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Alt Vurgu Kartları</h2>
            <p class="panel__desc">Sayfa altındaki 3'lü özellik kartları (Entegre Tesis, Sıfır Hata, Yeşil Enerji).</p>
          </div>
          <button type="button" id="fpAddHlBtn" class="btn btn--secondary btn--sm">+ Kart Ekle</button>
        </div>
        <div id="fpHighlightsList" class="repeater-list">${highlightRowsHtml}</div>
      </div>

      <div class="settings-footer">
        <button type="submit" id="saveFirmaProfiliBtn" class="btn btn--primary btn--lg">
          <span class="btn__text">Firma Profilini Kaydet</span>
        </button>
      </div>
    </form>
  `;

  bindImageUpload({
    fileInput: container.querySelector('#fp_img_file'),
    urlInput: container.querySelector('#fp_img_url'),
    previewImg: container.querySelector('#fp_img_preview'),
    uploadBtn: container.querySelector('#fp_upload_btn'),
  });

  const statsList = container.querySelector('#fpStatsList');
  const hlList = container.querySelector('#fpHighlightsList');

  const wireRemovers = (root) => {
    root.querySelectorAll('[data-remove-row]').forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', () => {
        btn.closest('[data-stat-row], [data-hl-row]')?.remove();
      });
    });
  };
  wireRemovers(statsList);
  wireRemovers(hlList);

  container.querySelector('#fpAddStatBtn').addEventListener('click', () => {
    statsList.insertAdjacentHTML(
      'beforeend',
      `
        <div class="repeater-row" data-stat-row>
          <input type="text" class="input" data-stat-val placeholder="Değer" />
          <input type="text" class="input" data-stat-lbl placeholder="Açıklama etiketi" />
          <button type="button" class="icon-btn icon-btn--danger" data-remove-row title="Kaldır">&times;</button>
        </div>
      `
    );
    wireRemovers(statsList);
  });

  container.querySelector('#fpAddHlBtn').addEventListener('click', () => {
    hlList.insertAdjacentHTML(
      'beforeend',
      `
        <div class="repeater-card" data-hl-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet</label>
              <input type="text" class="input" data-hl-badge placeholder="Rozet" />
            </div>
            <div class="field">
              <label class="field__label">Kart Başlığı</label>
              <input type="text" class="input" data-hl-title placeholder="Kart başlığı" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-hl-desc></textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Kartı Kaldır</button>
          </div>
        </div>
      `
    );
    wireRemovers(hlList);
  });

  const form = container.querySelector('#firmaProfiliForm');
  const saveBtn = container.querySelector('#saveFirmaProfiliBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nextStats = Array.from(statsList.querySelectorAll('[data-stat-row]'))
      .map((row) => ({
        deger: row.querySelector('[data-stat-val]').value.trim(),
        etiket: row.querySelector('[data-stat-lbl]').value.trim(),
      }))
      .filter((s) => s.deger || s.etiket);

    const nextHighlights = Array.from(hlList.querySelectorAll('[data-hl-row]'))
      .map((row) => ({
        badge: row.querySelector('[data-hl-badge]').value.trim(),
        title: row.querySelector('[data-hl-title]').value.trim(),
        desc: row.querySelector('[data-hl-desc]').value.trim(),
      }))
      .filter((h) => h.title || h.desc);

    const payload = {
      hero_tag: String(fd.get('hero_tag') || '').trim(),
      hero_title: String(fd.get('hero_title') || '').trim(),
      hero_desc: String(fd.get('hero_desc') || '').trim(),
      section_tag: String(fd.get('section_tag') || '').trim(),
      section_title: String(fd.get('section_title') || '').trim(),
      section_intro: String(fd.get('section_intro') || '').trim(),
      content: {
        image_url: String(fd.get('image_url') || '').trim(),
        stats: nextStats,
        highlights: nextHighlights,
      },
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      const res = await api.put('/api/admin/corporate/pages/firma-profili', payload);
      corpState.pages['firma-profili'] = res.page;
      showToast('Firma Profili başarıyla kaydedildi.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 2. ALT SEKME: YÖNETİM VE EKİBİMİZ
// =============================================================================
function renderTeamSubtab(container) {
  const rowsHtml = corpState.team.length
    ? corpState.team
        .map(
          (item) => `
            <tr>
              <td class="num">${formatNumber(item.sort_order)}</td>
              <td><span class="badge badge--neutral">${esc(item.role || '—')}</span></td>
              <td>
                <span class="cell-title">${esc(item.name)}</span>
                <span class="cell-sub">${esc((item.bio || '').slice(0, 110))}${(item.bio || '').length > 110 ? '…' : ''}</span>
              </td>
              <td>
                <span class="badge ${item.card_group === 'accent' ? 'badge--info' : 'badge--neutral'}">
                  ${item.card_group === 'accent' ? 'Alt Vurgu (2\'li)' : 'Ana Kart (3\'lü)'}
                </span>
              </td>
              <td>
                <label class="switch">
                  <input type="checkbox" class="corp-team-toggle" data-id="${item.id}" ${item.is_active ? 'checked' : ''} />
                  <span class="switch__slider"></span>
                </label>
              </td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="icon-btn corp-team-edit" data-id="${item.id}" title="Düzenle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button type="button" class="icon-btn icon-btn--danger corp-team-del" data-id="${item.id}" title="Sil">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="6" class="table-empty">Henüz ekip/yönetim kaydı eklenmemiş.</td></tr>';

  container.innerHTML = `
    <div class="settings-layout">
      ${renderPageHeaderEditorHtml('yonetim-ve-ekibimiz', 'Yönetim ve Ekibimiz')}

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Yönetim, Departman ve Ekip Kartları</h2>
            <p class="panel__desc">yonetim-ve-ekibimiz.html ve kurumsal.html sayfasında listelenen ekip ve kültür kartları.</p>
          </div>
          <button type="button" id="newTeamBtn" class="btn btn--primary">
            <span class="btn__text">+ Yeni Ekip / Birim Ekle</span>
          </button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="num">Sıra</th>
                <th>Birim / Ünvan</th>
                <th>Ad / Başlık &amp; Açıklama</th>
                <th>Yerleşim</th>
                <th>Aktif</th>
                <th class="col-actions">İşlem</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindPageHeaderEditor(container, 'yonetim-ve-ekibimiz');
  container.querySelector('#newTeamBtn').addEventListener('click', () => openTeamModal(null));

  container.querySelectorAll('.corp-team-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/corporate/team/${id}`, { is_active: nextVal });
        const item = corpState.team.find((x) => x.id === id);
        if (item) item.is_active = nextVal;
        showToast(nextVal ? 'Kayıt aktif edildi.' : 'Kayıt pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  container.querySelectorAll('.corp-team-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = corpState.team.find((x) => x.id === Number(btn.dataset.id));
      if (item) openTeamModal(item);
    });
  });

  container.querySelectorAll('.corp-team-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = corpState.team.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const ok = await confirmAction(`"${item.name}" kaydını silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/corporate/team/${item.id}`);
        showToast('Kayıt silindi.', 'success');
        await refreshTeamList();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function refreshTeamList() {
  const res = await api.get('/api/admin/corporate/team');
  corpState.team = res.items || [];
  renderActiveSubtab();
}

function openTeamModal(item) {
  const isEdit = Boolean(item);
  const body = openModal(
    isEdit ? `Düzenle — ${item.name}` : 'Yeni Ekip / Birim Ekle',
    `
      <form id="teamModalForm" class="form-stack">
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="tm_role">Birim / Ünvan Rozeti</label>
            <input id="tm_role" type="text" class="input" value="${esc(item?.role || '')}" placeholder="örn: Yönetim Kurulu" />
          </div>
          <div class="field">
            <label class="field__label" for="tm_group">Kart Yerleşimi</label>
            <select id="tm_group" class="select">
              <option value="primary" ${item?.card_group !== 'accent' ? 'selected' : ''}>Ana Kart (Üst 3'lü Grid)</option>
              <option value="accent" ${item?.card_group === 'accent' ? 'selected' : ''}>Alt Vurgu Kartı (2'li Grid)</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="tm_name">Ad Soyad / Birim Başlığı *</label>
          <input id="tm_name" type="text" class="input" value="${esc(item?.name || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="tm_bio">Açıklama / Özgeçmiş</label>
          <textarea id="tm_bio" rows="3" class="textarea">${esc(item?.bio || '')}</textarea>
        </div>
        <div class="field">
          <label class="field__label">Fotoğraf URL (Opsiyonel)</label>
          <div class="upload-field">
            <img id="tm_photo_preview" class="upload-preview ${item?.photo_url ? '' : 'is-hidden'}" src="${esc(item?.photo_url || '')}" alt="Önizleme" />
            <div class="upload-field__controls">
              <input id="tm_photo_url" type="text" class="input" value="${esc(item?.photo_url || '')}" placeholder="/assets/uploads/... veya https://..." />
              <label class="btn btn--secondary btn--sm upload-btn" id="tm_upload_btn">
                <input type="file" id="tm_photo_file" accept=".jpg,.jpeg,.png,.webp,.svg" hidden />
                <span class="btn__text">R2'ye Yükle</span>
              </label>
            </div>
          </div>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="tm_sort">Sıralama</label>
            <input id="tm_sort" type="number" class="input" value="${esc(item?.sort_order ?? corpState.team.length + 1)}" />
          </div>
          <div class="field">
            <label class="field__label">Durum</label>
            <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
              <span class="switch">
                <input id="tm_active" type="checkbox" ${!isEdit || item.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Göster</span>
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="tm_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="tm_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  bindImageUpload({
    fileInput: body.querySelector('#tm_photo_file'),
    urlInput: body.querySelector('#tm_photo_url'),
    previewImg: body.querySelector('#tm_photo_preview'),
    uploadBtn: body.querySelector('#tm_upload_btn'),
  });

  body.querySelector('#tm_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#tm_save');

  body.querySelector('#teamModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: body.querySelector('#tm_name').value.trim(),
      role: body.querySelector('#tm_role').value.trim(),
      bio: body.querySelector('#tm_bio').value.trim(),
      photo_url: body.querySelector('#tm_photo_url').value.trim(),
      card_group: body.querySelector('#tm_group').value,
      sort_order: Number(body.querySelector('#tm_sort').value) || 0,
      is_active: body.querySelector('#tm_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/corporate/team/${item.id}`, payload);
        showToast('Ekip kaydı güncellendi.', 'success');
      } else {
        await api.post('/api/admin/corporate/team', payload);
        showToast('Yeni ekip kaydı eklendi.', 'success');
      }
      closeModal();
      await refreshTeamList();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 3. ALT SEKME: GRUP ŞİRKETLERİ
// =============================================================================
function renderCompaniesSubtab(container) {
  const rowsHtml = corpState.companies.length
    ? corpState.companies
        .map(
          (item) => `
            <tr>
              <td class="num">${formatNumber(item.sort_order)}</td>
              <td><span class="badge badge--neutral">${esc(item.sector_badge || '—')}</span></td>
              <td>
                <span class="cell-title">${esc(item.name)}</span>
                <span class="cell-sub">${esc((item.description || '').slice(0, 120))}${(item.description || '').length > 120 ? '…' : ''}</span>
              </td>
              <td>
                <label class="switch">
                  <input type="checkbox" class="corp-comp-toggle" data-id="${item.id}" ${item.is_active ? 'checked' : ''} />
                  <span class="switch__slider"></span>
                </label>
              </td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="icon-btn corp-comp-edit" data-id="${item.id}" title="Düzenle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button type="button" class="icon-btn icon-btn--danger corp-comp-del" data-id="${item.id}" title="Sil">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="5" class="table-empty">Henüz grup şirketi eklenmemiş.</td></tr>';

  container.innerHTML = `
    <div class="settings-layout">
      ${renderPageHeaderEditorHtml('grup-sirketleri', 'Grup Şirketleri')}

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Grup Şirketleri Listesi</h2>
            <p class="panel__desc">grup-sirketleri.html ve kurumsal.html sayfasındaki grup şirketleri kartları.</p>
          </div>
          <button type="button" id="newCompanyBtn" class="btn btn--primary">
            <span class="btn__text">+ Yeni Grup Şirketi Ekle</span>
          </button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="num">Sıra</th>
                <th>Faaliyet Rozeti</th>
                <th>Şirket Adı &amp; Açıklama</th>
                <th>Aktif</th>
                <th class="col-actions">İşlem</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindPageHeaderEditor(container, 'grup-sirketleri');
  container.querySelector('#newCompanyBtn').addEventListener('click', () => openCompanyModal(null));

  container.querySelectorAll('.corp-comp-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/corporate/companies/${id}`, { is_active: nextVal });
        const item = corpState.companies.find((x) => x.id === id);
        if (item) item.is_active = nextVal;
        showToast(nextVal ? 'Şirket aktif edildi.' : 'Şirket pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  container.querySelectorAll('.corp-comp-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = corpState.companies.find((x) => x.id === Number(btn.dataset.id));
      if (item) openCompanyModal(item);
    });
  });

  container.querySelectorAll('.corp-comp-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = corpState.companies.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const ok = await confirmAction(`"${item.name}" grup şirketini silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/corporate/companies/${item.id}`);
        showToast('Grup şirketi silindi.', 'success');
        await refreshCompaniesList();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function refreshCompaniesList() {
  const res = await api.get('/api/admin/corporate/companies');
  corpState.companies = res.items || [];
  renderActiveSubtab();
}

function openCompanyModal(item) {
  const isEdit = Boolean(item);
  const body = openModal(
    isEdit ? `Düzenle — ${item.name}` : 'Yeni Grup Şirketi Ekle',
    `
      <form id="compModalForm" class="form-stack">
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="gc_badge">Faaliyet / Sektör Rozeti</label>
            <input id="gc_badge" type="text" class="input" value="${esc(item?.sector_badge || '')}" placeholder="örn: Ana Üretim" />
          </div>
          <div class="field">
            <label class="field__label" for="gc_sort">Sıralama</label>
            <input id="gc_sort" type="number" class="input" value="${esc(item?.sort_order ?? corpState.companies.length + 1)}" />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="gc_name">Şirket Adı *</label>
          <input id="gc_name" type="text" class="input" value="${esc(item?.name || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="gc_desc">Açıklama</label>
          <textarea id="gc_desc" rows="3" class="textarea">${esc(item?.description || '')}</textarea>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="gc_logo">Logo URL (Opsiyonel)</label>
            <input id="gc_logo" type="text" class="input" value="${esc(item?.logo_url || '')}" placeholder="/assets/uploads/..." />
          </div>
          <div class="field">
            <label class="field__label" for="gc_web">Web Sitesi (Opsiyonel)</label>
            <input id="gc_web" type="url" class="input" value="${esc(item?.website_url || '')}" placeholder="https://..." />
          </div>
        </div>
        <div class="field">
          <label style="display:inline-flex;align-items:center;gap:10px;cursor:pointer;">
            <span class="switch">
              <input id="gc_active" type="checkbox" ${!isEdit || item.is_active ? 'checked' : ''} />
              <span class="switch__slider"></span>
            </span>
            <span>Sitede Göster</span>
          </label>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="gc_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="gc_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Şirket Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  body.querySelector('#gc_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#gc_save');

  body.querySelector('#compModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: body.querySelector('#gc_name').value.trim(),
      sector_badge: body.querySelector('#gc_badge').value.trim(),
      description: body.querySelector('#gc_desc').value.trim(),
      logo_url: body.querySelector('#gc_logo').value.trim(),
      website_url: body.querySelector('#gc_web').value.trim(),
      sort_order: Number(body.querySelector('#gc_sort').value) || 0,
      is_active: body.querySelector('#gc_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/corporate/companies/${item.id}`, payload);
        showToast('Grup şirketi güncellendi.', 'success');
      } else {
        await api.post('/api/admin/corporate/companies', payload);
        showToast('Yeni grup şirketi eklendi.', 'success');
      }
      closeModal();
      await refreshCompaniesList();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 4. ALT SEKME: MİSYON VE VİZYONU
// =============================================================================
function renderMisyonVizyon(container) {
  const p = getPage('misyon-ve-vizyon');
  const content = p.content || {};
  const principles = Array.isArray(content.principles) ? content.principles : [];

  const principlesHtml = (principles.length ? principles : [{ badge: 'İlke 01', title: '', desc: '' }])
    .map(
      (pr) => `
        <div class="repeater-card" data-pr-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet</label>
              <input type="text" class="input" data-pr-badge value="${esc(pr.badge || '')}" placeholder="örn: İlke 01" />
            </div>
            <div class="field">
              <label class="field__label">İlke Başlığı</label>
              <input type="text" class="input" data-pr-title value="${esc(pr.title || '')}" placeholder="örn: Gezegene Saygı" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-pr-desc>${esc(pr.desc || '')}</textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>İlkeyi Kaldır</button>
          </div>
        </div>
      `
    )
    .join('');

  container.innerHTML = `
    <form id="misyonVizyonForm" class="settings-layout">
      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Misyon ve Vizyon — Sayfa Başlıkları</h2>
            <p class="panel__desc">misyon-ve-vizyon.html ve kurumsal.html sayfasındaki hero ve felsefe başlıkları.</p>
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label">Hero Üst Etiket</label>
            <input name="hero_tag" type="text" class="input" value="${esc(p.hero_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Hero Başlık</label>
            <input name="hero_title" type="text" class="input" value="${esc(p.hero_title)}" />
          </div>
          <div class="field field--full">
            <label class="field__label">Hero Açıklama</label>
            <textarea name="hero_desc" rows="2" class="textarea">${esc(p.hero_desc)}</textarea>
          </div>
          <div class="field">
            <label class="field__label">Bölüm Üst Etiket</label>
            <input name="section_tag" type="text" class="input" value="${esc(p.section_tag)}" />
          </div>
          <div class="field">
            <label class="field__label">Bölüm Ana Başlık</label>
            <input name="section_title" type="text" class="input" value="${esc(p.section_title)}" />
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Misyonumuz &amp; Vizyonumuz Kartları</h2>
          </div>
        </div>
        <div class="form-grid form-grid--2">
          <div class="field">
            <label class="field__label">Misyon Rozeti</label>
            <input name="mission_badge" type="text" class="input" value="${esc(content.mission_badge || 'Misyonumuz')}" />
          </div>
          <div class="field">
            <label class="field__label">Vizyon Rozeti</label>
            <input name="vision_badge" type="text" class="input" value="${esc(content.vision_badge || 'Vizyonumuz')}" />
          </div>
          <div class="field">
            <label class="field__label">Misyon Başlığı</label>
            <input name="mission_title" type="text" class="input" value="${esc(content.mission_title || '')}" />
          </div>
          <div class="field">
            <label class="field__label">Vizyon Başlığı</label>
            <input name="vision_title" type="text" class="input" value="${esc(content.vision_title || '')}" />
          </div>
          <div class="field">
            <label class="field__label">Misyon Açıklaması</label>
            <textarea name="mission_desc" rows="4" class="textarea">${esc(content.mission_desc || '')}</textarea>
          </div>
          <div class="field">
            <label class="field__label">Vizyon Açıklaması</label>
            <textarea name="vision_desc" rows="4" class="textarea">${esc(content.vision_desc || '')}</textarea>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Temel İlkelerimiz Kartları</h2>
            <p class="panel__desc">Misyon &amp; Vizyon altındaki 3'lü temel ilke kartları (İlke 01, İlke 02, İlke 03).</p>
          </div>
          <button type="button" id="mvAddPrBtn" class="btn btn--secondary btn--sm">+ İlke Ekle</button>
        </div>
        <div id="mvPrinciplesList" class="repeater-list">${principlesHtml}</div>
      </div>

      <div class="settings-footer">
        <button type="submit" id="saveMisyonVizyonBtn" class="btn btn--primary btn--lg">
          <span class="btn__text">Misyon ve Vizyonu Kaydet</span>
        </button>
      </div>
    </form>
  `;

  const prList = container.querySelector('#mvPrinciplesList');
  const wireRemovers = () => {
    prList.querySelectorAll('[data-remove-row]').forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', () => btn.closest('[data-pr-row]')?.remove());
    });
  };
  wireRemovers();

  container.querySelector('#mvAddPrBtn').addEventListener('click', () => {
    const nextNum = String(prList.querySelectorAll('[data-pr-row]').length + 1).padStart(2, '0');
    prList.insertAdjacentHTML(
      'beforeend',
      `
        <div class="repeater-card" data-pr-row>
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet</label>
              <input type="text" class="input" data-pr-badge value="İlke ${nextNum}" />
            </div>
            <div class="field">
              <label class="field__label">İlke Başlığı</label>
              <input type="text" class="input" data-pr-title placeholder="İlke başlığı" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama</label>
              <textarea rows="2" class="textarea" data-pr-desc></textarea>
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>İlkeyi Kaldır</button>
          </div>
        </div>
      `
    );
    wireRemovers();
  });

  const form = container.querySelector('#misyonVizyonForm');
  const saveBtn = container.querySelector('#saveMisyonVizyonBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nextPrinciples = Array.from(prList.querySelectorAll('[data-pr-row]'))
      .map((row) => ({
        badge: row.querySelector('[data-pr-badge]').value.trim(),
        title: row.querySelector('[data-pr-title]').value.trim(),
        desc: row.querySelector('[data-pr-desc]').value.trim(),
      }))
      .filter((pr) => pr.title || pr.desc);

    const payload = {
      hero_tag: String(fd.get('hero_tag') || '').trim(),
      hero_title: String(fd.get('hero_title') || '').trim(),
      hero_desc: String(fd.get('hero_desc') || '').trim(),
      section_tag: String(fd.get('section_tag') || '').trim(),
      section_title: String(fd.get('section_title') || '').trim(),
      section_intro: '',
      content: {
        mission_badge: String(fd.get('mission_badge') || '').trim(),
        mission_title: String(fd.get('mission_title') || '').trim(),
        mission_desc: String(fd.get('mission_desc') || '').trim(),
        vision_badge: String(fd.get('vision_badge') || '').trim(),
        vision_title: String(fd.get('vision_title') || '').trim(),
        vision_desc: String(fd.get('vision_desc') || '').trim(),
        principles: nextPrinciples,
      },
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      const res = await api.put('/api/admin/corporate/pages/misyon-ve-vizyon', payload);
      corpState.pages['misyon-ve-vizyon'] = res.page;
      showToast('Misyon ve Vizyon bilgileri kaydedildi.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 5. ALT SEKME: SPONSORLUKLAR VE ÖDÜLLER
// =============================================================================
function renderAwardsSubtab(container) {
  const rowsHtml = corpState.awards.length
    ? corpState.awards
        .map(
          (item) => `
            <tr>
              <td class="num">${formatNumber(item.sort_order)}</td>
              <td>
                <span class="badge ${item.category === 'sponsorship' ? 'badge--info' : 'badge--success'}">
                  ${item.category === 'sponsorship' ? 'Sponsorluk' : 'Ödül'}
                </span>
              </td>
              <td><span class="badge badge--neutral">${esc(item.badge || '—')}</span></td>
              <td>
                <span class="cell-title">${esc(item.title)}${item.year ? ` (${esc(item.year)})` : ''}</span>
                <span class="cell-sub">${esc((item.description || '').slice(0, 110))}${(item.description || '').length > 110 ? '…' : ''}</span>
              </td>
              <td>
                <label class="switch">
                  <input type="checkbox" class="corp-award-toggle" data-id="${item.id}" ${item.is_active ? 'checked' : ''} />
                  <span class="switch__slider"></span>
                </label>
              </td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="icon-btn corp-award-edit" data-id="${item.id}" title="Düzenle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button type="button" class="icon-btn icon-btn--danger corp-award-del" data-id="${item.id}" title="Sil">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="6" class="table-empty">Henüz ödül veya sponsorluk eklenmemiş.</td></tr>';

  container.innerHTML = `
    <div class="settings-layout">
      ${renderPageHeaderEditorHtml('sponsorluklar-ve-oduller', 'Sponsorluklar ve Ödüller')}

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Ödüller ve Sosyal Sorumluluk Sponsorlukları</h2>
            <p class="panel__desc">sponsorluklar-ve-oduller.html ve kurumsal.html sayfasında listelenen başarı kartları.</p>
          </div>
          <button type="button" id="newAwardBtn" class="btn btn--primary">
            <span class="btn__text">+ Yeni Ödül / Sponsorluk Ekle</span>
          </button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="num">Sıra</th>
                <th>Tür</th>
                <th>Rozet</th>
                <th>Başlık &amp; Açıklama</th>
                <th>Aktif</th>
                <th class="col-actions">İşlem</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindPageHeaderEditor(container, 'sponsorluklar-ve-oduller');
  container.querySelector('#newAwardBtn').addEventListener('click', () => openAwardModal(null));

  container.querySelectorAll('.corp-award-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/corporate/awards/${id}`, { is_active: nextVal });
        const item = corpState.awards.find((x) => x.id === id);
        if (item) item.is_active = nextVal;
        showToast(nextVal ? 'Kayıt aktif edildi.' : 'Kayıt pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  container.querySelectorAll('.corp-award-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = corpState.awards.find((x) => x.id === Number(btn.dataset.id));
      if (item) openAwardModal(item);
    });
  });

  container.querySelectorAll('.corp-award-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = corpState.awards.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const ok = await confirmAction(`"${item.title}" kaydını silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/corporate/awards/${item.id}`);
        showToast('Kayıt silindi.', 'success');
        await refreshAwardsList();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function refreshAwardsList() {
  const res = await api.get('/api/admin/corporate/awards');
  corpState.awards = res.items || [];
  renderActiveSubtab();
}

function openAwardModal(item) {
  const isEdit = Boolean(item);
  const body = openModal(
    isEdit ? `Düzenle — ${item.title}` : 'Yeni Ödül / Sponsorluk Ekle',
    `
      <form id="awardModalForm" class="form-stack">
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="aw_cat">Kategori Türü</label>
            <select id="aw_cat" class="select">
              <option value="award" ${item?.category !== 'sponsorship' ? 'selected' : ''}>Ödül (Üst 3'lü Grid)</option>
              <option value="sponsorship" ${item?.category === 'sponsorship' ? 'selected' : ''}>Sponsorluk / Sosyal Sorumluluk (Alt 2'li Grid)</option>
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="aw_year">Yıl (Opsiyonel)</label>
            <input id="aw_year" type="text" class="input" value="${esc(item?.year || '')}" placeholder="örn: 2025" />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="aw_badge">Üst Rozet</label>
          <input id="aw_badge" type="text" class="input" value="${esc(item?.badge || '')}" placeholder="örn: Endüstriyel Tasarım Ödülü" />
        </div>
        <div class="field">
          <label class="field__label" for="aw_title">Başlık *</label>
          <input id="aw_title" type="text" class="input" value="${esc(item?.title || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="aw_desc">Açıklama</label>
          <textarea id="aw_desc" rows="3" class="textarea">${esc(item?.description || '')}</textarea>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="aw_sort">Sıralama</label>
            <input id="aw_sort" type="number" class="input" value="${esc(item?.sort_order ?? corpState.awards.length + 1)}" />
          </div>
          <div class="field">
            <label class="field__label">Durum</label>
            <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
              <span class="switch">
                <input id="aw_active" type="checkbox" ${!isEdit || item.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Göster</span>
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="aw_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="aw_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  body.querySelector('#aw_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#aw_save');

  body.querySelector('#awardModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: body.querySelector('#aw_title').value.trim(),
      badge: body.querySelector('#aw_badge').value.trim(),
      category: body.querySelector('#aw_cat').value,
      year: body.querySelector('#aw_year').value.trim(),
      description: body.querySelector('#aw_desc').value.trim(),
      sort_order: Number(body.querySelector('#aw_sort').value) || 0,
      is_active: body.querySelector('#aw_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/corporate/awards/${item.id}`, payload);
        showToast('Kayıt güncellendi.', 'success');
      } else {
        await api.post('/api/admin/corporate/awards', payload);
        showToast('Yeni kayıt eklendi.', 'success');
      }
      closeModal();
      await refreshAwardsList();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}

// =============================================================================
// 6. ALT SEKME: SIKÇA SORULAN SORULAR (S.S.S.)
// =============================================================================
function renderFaqsSubtab(container) {
  const rowsHtml = corpState.faqs.length
    ? corpState.faqs
        .map(
          (item) => `
            <tr>
              <td class="num">${formatNumber(item.sort_order)}</td>
              <td>
                <span class="cell-title">${esc(item.question)}</span>
                <span class="cell-sub">${esc((item.answer || '').slice(0, 140))}${(item.answer || '').length > 140 ? '…' : ''}</span>
              </td>
              <td>
                <label class="switch">
                  <input type="checkbox" class="corp-faq-toggle" data-id="${item.id}" ${item.is_active ? 'checked' : ''} />
                  <span class="switch__slider"></span>
                </label>
              </td>
              <td class="col-actions">
                <div class="row-actions">
                  <button type="button" class="icon-btn corp-faq-edit" data-id="${item.id}" title="Düzenle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                  <button type="button" class="icon-btn icon-btn--danger corp-faq-del" data-id="${item.id}" title="Sil">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                  </button>
                </div>
              </td>
            </tr>
          `
        )
        .join('')
    : '<tr><td colspan="4" class="table-empty">Henüz soru eklenmemiş.</td></tr>';

  container.innerHTML = `
    <div class="settings-layout">
      ${renderPageHeaderEditorHtml('sss', 'Sıkça Sorulan Sorular')}

      <div class="panel">
        <div class="panel__header">
          <div>
            <h2 class="panel__title">Sıkça Sorulan Sorular (S.S.S.)</h2>
            <p class="panel__desc">sss.html ve kurumsal.html sayfasında akordeon olarak gösterilen soru ve yanıtlar.</p>
          </div>
          <button type="button" id="newFaqBtn" class="btn btn--primary">
            <span class="btn__text">+ Yeni Soru Ekle</span>
          </button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="num">Sıra</th>
                <th>Soru &amp; Yanıt</th>
                <th>Aktif</th>
                <th class="col-actions">İşlem</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  bindPageHeaderEditor(container, 'sss');
  container.querySelector('#newFaqBtn').addEventListener('click', () => openFaqModal(null));

  container.querySelectorAll('.corp-faq-toggle').forEach((toggle) => {
    toggle.addEventListener('change', async () => {
      const id = Number(toggle.dataset.id);
      const nextVal = toggle.checked ? 1 : 0;
      toggle.disabled = true;
      try {
        await api.put(`/api/admin/corporate/faqs/${id}`, { is_active: nextVal });
        const item = corpState.faqs.find((x) => x.id === id);
        if (item) item.is_active = nextVal;
        showToast(nextVal ? 'Soru aktif edildi.' : 'Soru pasife alındı.', 'success');
      } catch (err) {
        toggle.checked = !toggle.checked;
        showToast(err.message, 'error');
      } finally {
        toggle.disabled = false;
      }
    });
  });

  container.querySelectorAll('.corp-faq-edit').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = corpState.faqs.find((x) => x.id === Number(btn.dataset.id));
      if (item) openFaqModal(item);
    });
  });

  container.querySelectorAll('.corp-faq-del').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = corpState.faqs.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const ok = await confirmAction(`"${item.question}" sorusunu silmek istiyor musunuz?`);
      if (!ok) return;
      try {
        await api.del(`/api/admin/corporate/faqs/${item.id}`);
        showToast('Soru silindi.', 'success');
        await refreshFaqsList();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function refreshFaqsList() {
  const res = await api.get('/api/admin/corporate/faqs');
  corpState.faqs = res.items || [];
  renderActiveSubtab();
}

function openFaqModal(item) {
  const isEdit = Boolean(item);
  const body = openModal(
    isEdit ? 'Soruyu Düzenle' : 'Yeni Soru Ekle',
    `
      <form id="faqModalForm" class="form-stack">
        <div class="field">
          <label class="field__label" for="fq_q">Soru *</label>
          <input id="fq_q" type="text" class="input" value="${esc(item?.question || '')}" required />
        </div>
        <div class="field">
          <label class="field__label" for="fq_a">Yanıt *</label>
          <textarea id="fq_a" rows="4" class="textarea" required>${esc(item?.answer || '')}</textarea>
        </div>
        <div class="form-grid form-grid--2" style="padding:0;">
          <div class="field">
            <label class="field__label" for="fq_sort">Sıralama</label>
            <input id="fq_sort" type="number" class="input" value="${esc(item?.sort_order ?? corpState.faqs.length + 1)}" />
          </div>
          <div class="field">
            <label class="field__label">Durum</label>
            <label style="display:inline-flex;align-items:center;gap:10px;padding-top:6px;cursor:pointer;">
              <span class="switch">
                <input id="fq_active" type="checkbox" ${!isEdit || item.is_active ? 'checked' : ''} />
                <span class="switch__slider"></span>
              </span>
              <span>Sitede Göster</span>
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn--secondary" id="fq_cancel">İptal</button>
          <button type="submit" class="btn btn--primary" id="fq_save">
            <span class="btn__text">${isEdit ? 'Kaydet' : 'Soru Ekle'}</span>
          </button>
        </div>
      </form>
    `
  );

  body.querySelector('#fq_cancel').addEventListener('click', closeModal);
  const saveBtn = body.querySelector('#fq_save');

  body.querySelector('#faqModalForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      question: body.querySelector('#fq_q').value.trim(),
      answer: body.querySelector('#fq_a').value.trim(),
      sort_order: Number(body.querySelector('#fq_sort').value) || 0,
      is_active: body.querySelector('#fq_active').checked ? 1 : 0,
    };

    setButtonLoading(saveBtn, true, 'Kaydediliyor...');
    try {
      if (isEdit) {
        await api.put(`/api/admin/corporate/faqs/${item.id}`, payload);
        showToast('Soru güncellendi.', 'success');
      } else {
        await api.post('/api/admin/corporate/faqs', payload);
        showToast('Yeni soru eklendi.', 'success');
      }
      closeModal();
      await refreshFaqsList();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLoading(saveBtn, false);
    }
  });
}
