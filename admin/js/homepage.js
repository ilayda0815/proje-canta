/**
 * Nova Pak Admin Panel — Ana Sayfa & Vitrin Yönetimi (5 Akordeon Kart)
 *   1. Üst Hero & Slogan
 *   2. 4'lü İstatistik Kartları
 *   3. Plastik Poşet vs. Nova Pak
 *   4. Üretim Standartlarımız (01–04)
 *   5. İmalatçı CTA Bandı
 */

import { api } from './api.js';
import { esc, setButtonLoading, showToast } from './ui.js';

function safeParseArray(raw, fallback = []) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // ignore
    }
  }
  return fallback;
}

const DEFAULT_PLASTIC_ITEMS = [
  { title: '12 Dakikalık Ömür:', desc: 'Birkaç dakika içinde çöpe atılır, doğada 500 yıl yok olmaz.' },
  { title: 'Solventli Boyalar:', desc: 'Gıdaya ve çevreye zararlı kimyasal mürekkepler barındırır.' },
  { title: 'Sıfır Prestij Değeri:', desc: 'Müşteri tarafından saklanmaz, markanıza katma değer katmaz.' },
];

const DEFAULT_ECO_ITEMS = [
  { title: 'Yeniden Kullanılabilir:', desc: 'Plastik yerine yeniden kullanılabilir bez çanta tercih ederek çevreye duyarlı bir adım atın.' },
  { title: 'Doğa Dostu Alternatif:', desc: 'Tek kullanımlık poşet atıklarını azaltarak sürdürülebilir bir geleceğe katkı sağlayın.' },
  { title: 'Kalıcı Marka Prestiji:', desc: 'Uzun ömürlü ve dayanıklı kullanım sunan bez çantalar ile logonuz sürekli görünür kalsın.' },
];

const DEFAULT_PROCESS_STEPS = [
  { step: '01', title: 'İhtiyaç & Ebat Analizi', desc: 'Sektörünüze, ürün boyutlarınıza ve kurumsal kimliğinize göre en uygun kumaş kalınlığı ve körük geometrisi belirlenir.' },
  { step: '02', title: '3D Tasarım & Numune Onayı', desc: 'Logonuz grafik ekibimizce modellenir; 24 saat içinde 3D dijital görsel ve fiziksel numune hazırlanarak onayınıza sunulur.' },
  { step: '03', title: 'Yüksek Kaliteli İmalat', desc: 'Otomatik dikiş hatlarımızda, birinci sınıf iplik ve kumaş hammaddeleriyle sıfır hata ve kopmaz mukavemet standardıyla imal edilir.' },
  { step: '04', title: 'Zamanında Güvenli Sevkiyat', desc: 'Kalite kontrol süreçlerinin ardından paletli, hijyenik ve korumalı paketlemeyle fabrikanıza veya deponuza zamanında teslim edilir.' },
];

async function savePartialSettings(btn, payload, successMsg) {
  setButtonLoading(btn, true, 'Kaydediliyor...');
  try {
    await api.put('/api/admin/settings', { settings: payload });
    showToast(successMsg || 'Değişiklikler kaydedildi.', 'success');
  } catch (err) {
    showToast(err.message || 'Kaydedilemedi.', 'error');
  } finally {
    setButtonLoading(btn, false);
  }
}

export async function loadHomepageTab() {
  const host = document.getElementById('homepageAccordionsHost');
  if (!host) return;

  host.innerHTML = '<div class="panel"><div class="table-empty">Ana sayfa içerikleri yükleniyor...</div></div>';

  const res = await api.get('/api/admin/settings');
  const s = res.settings || {};

  const plasticItems = safeParseArray(s.sustain_plastic_items, DEFAULT_PLASTIC_ITEMS);
  const ecoItems = safeParseArray(s.sustain_eco_items, DEFAULT_ECO_ITEMS);
  const processSteps = safeParseArray(s.process_steps, DEFAULT_PROCESS_STEPS);

  const renderCompareRows = (items, prefix) =>
    items
      .map(
        (it) => `
          <div class="repeater-row" data-cmp-row="${prefix}">
            <input type="text" class="input" data-cmp-title placeholder="Kısa başlık" value="${esc(it.title || '')}" />
            <input type="text" class="input" data-cmp-desc placeholder="Açıklama" value="${esc(it.desc || '')}" />
            <button type="button" class="icon-btn icon-btn--danger" data-remove-row title="Kaldır">&times;</button>
          </div>
        `
      )
      .join('');

  const renderProcessRows = (steps) =>
    steps
      .map(
        (st) => `
          <div class="repeater-card" data-proc-row>
            <div class="form-grid form-grid--2" style="padding:0;">
              <div class="field">
                <label class="field__label">Adım No</label>
                <input type="text" class="input" data-proc-step value="${esc(st.step || '')}" placeholder="01" />
              </div>
              <div class="field">
                <label class="field__label">Kart Başlığı</label>
                <input type="text" class="input" data-proc-title value="${esc(st.title || '')}" />
              </div>
              <div class="field field--full">
                <label class="field__label">Açıklama</label>
                <textarea rows="2" class="textarea" data-proc-desc>${esc(st.desc || '')}</textarea>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:8px;">
              <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Adımı Kaldır</button>
            </div>
          </div>
        `
      )
      .join('');

  host.innerHTML = `
    <div class="cms-accordion-stack">

      <!-- 1. ÜST HERO & SLOGAN -->
      <details class="cms-accordion" data-hp-acc="hero">
        <summary class="cms-accordion__summary">
          <div class="cms-accordion__left">
            <span class="cms-accordion__num">01</span>
            <div>
              <strong class="cms-accordion__title">1. Üst Hero &amp; Slogan</strong>
              <span class="cms-accordion__sub">Karşılama başlığı, açıklama, ana aksiyon butonları ve marka sloganı</span>
            </div>
          </div>
          <div class="cms-accordion__right">
            <span class="cms-location-badge">Ana Sayfa • En Üst Banner</span>
            <span class="cms-accordion__chev" aria-hidden="true">▾</span>
          </div>
        </summary>
        <form id="hpHeroForm" class="cms-accordion__body">
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Rozet (Eyebrow)</label>
              <input name="hero_eyebrow" type="text" class="input" value="${esc(s.hero_eyebrow || '01 / ÖZEL İMALAT • PREMİUM AMBALAJ')}" />
            </div>
            <div class="field">
              <label class="field__label">Hero Ana Başlık</label>
              <input name="hero_baslik" type="text" class="input" value="${esc(s.hero_baslik || 'Nova Pak Çanta Koleksiyonu')}" />
            </div>
            <div class="field field--full">
              <label class="field__label">Hero Açıklaması</label>
              <textarea name="hero_aciklama" rows="2" class="textarea">${esc(s.hero_aciklama || '')}</textarea>
            </div>
            <div class="field">
              <label class="field__label">Birincil Buton Metni</label>
              <input name="hero_cta_primary" type="text" class="input" value="${esc(s.hero_cta_primary || 'Koleksiyonu İncele')}" />
            </div>
            <div class="field">
              <label class="field__label">İkincil Buton Metni</label>
              <input name="hero_cta_secondary" type="text" class="input" value="${esc(s.hero_cta_secondary || 'Hızlı Teklif Al →')}" />
            </div>
            <div class="field field--full">
              <label class="field__label">Kurumsal Slogan</label>
              <input name="slogan" type="text" class="input" value="${esc(s.slogan || 'Doğaya dost, geleceğe değer...')}" />
            </div>
          </div>
          <div class="cms-accordion__foot">
            <button type="submit" id="hpHeroSaveBtn" class="btn btn--primary btn--sm">
              <span class="btn__text">Hero &amp; Sloganı Kaydet</span>
            </button>
          </div>
        </form>
      </details>

      <!-- 2. 4'LÜ İSTATİSTİK KARTLARI -->
      <details class="cms-accordion" data-hp-acc="stats">
        <summary class="cms-accordion__summary">
          <div class="cms-accordion__left">
            <span class="cms-accordion__num">02</span>
            <div>
              <strong class="cms-accordion__title">2. 4'lü İstatistik Kartları</strong>
              <span class="cms-accordion__sub">500+, 250K+, Tamamen Özel ve %99.4 rakam kartları</span>
            </div>
          </div>
          <div class="cms-accordion__right">
            <span class="cms-location-badge">İstatistik Şeridi • 4 Kart</span>
            <span class="cms-accordion__chev" aria-hidden="true">▾</span>
          </div>
        </summary>
        <form id="hpStatsForm" class="cms-accordion__body">
          <div class="stat-settings-list" style="padding:0;">
            ${[1, 2, 3, 4]
              .map(
                (i) => `
                  <div class="stat-setting-row">
                    <div class="field">
                      <label class="field__label">Kart ${i} — Ana Değer (Lacivert)</label>
                      <input name="stat_${i}_main" type="text" class="input" value="${esc(s[`stat_${i}_main`] || '')}" />
                    </div>
                    <div class="field">
                      <label class="field__label">Vurgu Eki (Bakır)</label>
                      <input name="stat_${i}_accent" type="text" class="input" value="${esc(s[`stat_${i}_accent`] || '')}" />
                    </div>
                    <div class="field">
                      <label class="field__label">Alt Açıklama</label>
                      <input name="stat_${i}_label" type="text" class="input" value="${esc(s[`stat_${i}_label`] || '')}" />
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
          <div class="cms-accordion__foot">
            <button type="submit" id="hpStatsSaveBtn" class="btn btn--primary btn--sm">
              <span class="btn__text">İstatistik Kartlarını Kaydet</span>
            </button>
          </div>
        </form>
      </details>

      <!-- 3. PLASTİK POŞET VS. NOVA PAK -->
      <details class="cms-accordion" data-hp-acc="sustain">
        <summary class="cms-accordion__summary">
          <div class="cms-accordion__left">
            <span class="cms-accordion__num">03</span>
            <div>
              <strong class="cms-accordion__title">3. Plastik Poşet vs. Nova Pak</strong>
              <span class="cms-accordion__sub">Sürdürülebilirlik karşılaştırma başlıkları ve sol/sağ maddeleri</span>
            </div>
          </div>
          <div class="cms-accordion__right">
            <span class="cms-location-badge">Ana Sayfa • Karşılaştırma</span>
            <span class="cms-accordion__chev" aria-hidden="true">▾</span>
          </div>
        </summary>
        <form id="hpSustainForm" class="cms-accordion__body">
          <div class="form-grid form-grid--2" style="padding:0;margin-bottom:16px;">
            <div class="field">
              <label class="field__label">Bölüm Üst Etiket</label>
              <input name="sustain_tag" type="text" class="input" value="${esc(s.sustain_tag || 'Döngüsel Ekonomi & Ekoloji')}" />
            </div>
            <div class="field">
              <label class="field__label">Bölüm Ana Başlık</label>
              <input name="sustain_title" type="text" class="input" value="${esc(s.sustain_title || 'Geleceğe Sorumluluk: Plastik Poşet vs. Nova Pak')}" />
            </div>
          </div>

          <div class="cms-compare-split">
            <div class="repeater-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong style="font-size:13px;color:var(--danger);">Sol Sütun — Plastik Poşet (✕)</strong>
                <button type="button" id="hpAddPlasticBtn" class="btn btn--secondary btn--sm">+ Madde</button>
              </div>
              <div class="form-stack" style="gap:10px;margin-bottom:12px;">
                <input name="sustain_plastic_badge" type="text" class="input" placeholder="Rozet" value="${esc(s.sustain_plastic_badge || 'Geleneksel Tek Kullanımlık Plastik')}" />
                <input name="sustain_plastic_title" type="text" class="input" placeholder="Sütun Başlığı" value="${esc(s.sustain_plastic_title || 'Çevre Kirliliği ve Zayıf Marka Algısı')}" />
              </div>
              <div id="hpPlasticList" class="repeater-list" style="padding:0;">${renderCompareRows(plasticItems, 'plastic')}</div>
            </div>

            <div class="repeater-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong style="font-size:13px;color:var(--success);">Sağ Sütun — Nova Pak Doğa Dostu (✓)</strong>
                <button type="button" id="hpAddEcoBtn" class="btn btn--secondary btn--sm">+ Madde</button>
              </div>
              <div class="form-stack" style="gap:10px;margin-bottom:12px;">
                <input name="sustain_eco_badge" type="text" class="input" placeholder="Rozet" value="${esc(s.sustain_eco_badge || 'Nova Pak Doğa Dostu Çanta İmalatı')}" />
                <input name="sustain_eco_title" type="text" class="input" placeholder="Sütun Başlığı" value="${esc(s.sustain_eco_title || 'Yeniden Kullanılabilir & Çevreye Duyarlı Ambalaj')}" />
              </div>
              <div id="hpEcoList" class="repeater-list" style="padding:0;">${renderCompareRows(ecoItems, 'eco')}</div>
            </div>
          </div>

          <div class="cms-accordion__foot">
            <button type="submit" id="hpSustainSaveBtn" class="btn btn--primary btn--sm">
              <span class="btn__text">Karşılaştırma Bölümünü Kaydet</span>
            </button>
          </div>
        </form>
      </details>

      <!-- 4. ÜRETİM STANDARTLARIMIZ (01–04) -->
      <details class="cms-accordion" data-hp-acc="process">
        <summary class="cms-accordion__summary">
          <div class="cms-accordion__left">
            <span class="cms-accordion__num">04</span>
            <div>
              <strong class="cms-accordion__title">4. Üretim Standartlarımız (01–04)</strong>
              <span class="cms-accordion__sub">Konseptten sevkiyata sipariş ve imalat aşama kartları</span>
            </div>
          </div>
          <div class="cms-accordion__right">
            <span class="cms-location-badge">Ana Sayfa • Süreç Kartları</span>
            <span class="cms-accordion__chev" aria-hidden="true">▾</span>
          </div>
        </summary>
        <form id="hpProcessForm" class="cms-accordion__body">
          <div class="form-grid form-grid--2" style="padding:0;margin-bottom:14px;">
            <div class="field">
              <label class="field__label">Bölüm Üst Etiket</label>
              <input name="process_tag" type="text" class="input" value="${esc(s.process_tag || 'Üretim Standartlarımız')}" />
            </div>
            <div class="field">
              <label class="field__label">Bölüm Ana Başlık</label>
              <input name="process_title" type="text" class="input" value="${esc(s.process_title || 'Konseptten Sevkiyata: 4 Kusursuz Adım')}" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-bottom:10px;">
            <button type="button" id="hpAddProcessBtn" class="btn btn--secondary btn--sm">+ Adım Kartı Ekle</button>
          </div>
          <div id="hpProcessList" class="repeater-list" style="padding:0;">${renderProcessRows(processSteps)}</div>
          <div class="cms-accordion__foot">
            <button type="submit" id="hpProcessSaveBtn" class="btn btn--primary btn--sm">
              <span class="btn__text">Üretim Standartlarını Kaydet</span>
            </button>
          </div>
        </form>
      </details>

      <!-- 5. İMALATÇI CTA BANDI -->
      <details class="cms-accordion" data-hp-acc="cta">
        <summary class="cms-accordion__summary">
          <div class="cms-accordion__left">
            <span class="cms-accordion__num">05</span>
            <div>
              <strong class="cms-accordion__title">5. İmalatçı CTA Bandı</strong>
              <span class="cms-accordion__sub">Sayfa sonundaki lacivert hızlı teklif ve fabrika iletişim çağrı bandı</span>
            </div>
          </div>
          <div class="cms-accordion__right">
            <span class="cms-location-badge">Ana Sayfa • Alt Lacivert Band</span>
            <span class="cms-accordion__chev" aria-hidden="true">▾</span>
          </div>
        </summary>
        <form id="hpCtaForm" class="cms-accordion__body">
          <div class="form-grid form-grid--2" style="padding:0;">
            <div class="field">
              <label class="field__label">Üst Etiket</label>
              <input name="cta_tag" type="text" class="input" value="${esc(s.cta_tag || 'Kurumsal İmalatçı Avantajı')}" />
            </div>
            <div class="field">
              <label class="field__label">İkincil Buton Metni</label>
              <input name="cta_secondary_btn" type="text" class="input" value="${esc(s.cta_secondary_btn || 'Fabrika & İletişim Bilgileri →')}" />
            </div>
            <div class="field field--full">
              <label class="field__label">Ana Başlık</label>
              <input name="cta_title" type="text" class="input" value="${esc(s.cta_title || 'Özgür KIRMAZ • NOVA PAK ÇANTA & PROMOSYON')}" />
            </div>
            <div class="field field--full">
              <label class="field__label">Açıklama Metni</label>
              <textarea name="cta_desc" rows="3" class="textarea">${esc(s.cta_desc || '')}</textarea>
            </div>
          </div>
          <div class="cms-accordion__foot">
            <button type="submit" id="hpCtaSaveBtn" class="btn btn--primary btn--sm">
              <span class="btn__text">CTA Bandını Kaydet</span>
            </button>
          </div>
        </form>
      </details>

    </div>
  `;

  // Wire row removers
  const wireRemovers = (root) => {
    root.querySelectorAll('[data-remove-row]').forEach((btn) => {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', () => {
        btn.closest('[data-cmp-row], [data-proc-row]')?.remove();
      });
    });
  };
  wireRemovers(host);

  const plasticList = host.querySelector('#hpPlasticList');
  const ecoList = host.querySelector('#hpEcoList');
  const processList = host.querySelector('#hpProcessList');

  host.querySelector('#hpAddPlasticBtn').addEventListener('click', () => {
    plasticList.insertAdjacentHTML(
      'beforeend',
      `<div class="repeater-row" data-cmp-row="plastic">
         <input type="text" class="input" data-cmp-title placeholder="Kısa başlık" />
         <input type="text" class="input" data-cmp-desc placeholder="Açıklama" />
         <button type="button" class="icon-btn icon-btn--danger" data-remove-row title="Kaldır">&times;</button>
       </div>`
    );
    wireRemovers(plasticList);
  });

  host.querySelector('#hpAddEcoBtn').addEventListener('click', () => {
    ecoList.insertAdjacentHTML(
      'beforeend',
      `<div class="repeater-row" data-cmp-row="eco">
         <input type="text" class="input" data-cmp-title placeholder="Kısa başlık" />
         <input type="text" class="input" data-cmp-desc placeholder="Açıklama" />
         <button type="button" class="icon-btn icon-btn--danger" data-remove-row title="Kaldır">&times;</button>
       </div>`
    );
    wireRemovers(ecoList);
  });

  host.querySelector('#hpAddProcessBtn').addEventListener('click', () => {
    const nextStep = String(processList.querySelectorAll('[data-proc-row]').length + 1).padStart(2, '0');
    processList.insertAdjacentHTML(
      'beforeend',
      `<div class="repeater-card" data-proc-row>
         <div class="form-grid form-grid--2" style="padding:0;">
           <div class="field"><label class="field__label">Adım No</label><input type="text" class="input" data-proc-step value="${nextStep}" /></div>
           <div class="field"><label class="field__label">Kart Başlığı</label><input type="text" class="input" data-proc-title placeholder="Başlık" /></div>
           <div class="field field--full"><label class="field__label">Açıklama</label><textarea rows="2" class="textarea" data-proc-desc></textarea></div>
         </div>
         <div style="display:flex;justify-content:flex-end;margin-top:8px;">
           <button type="button" class="btn btn--danger-soft btn--sm" data-remove-row>Adımı Kaldır</button>
         </div>
       </div>`
    );
    wireRemovers(processList);
  });

  // 1. Save Hero
  host.querySelector('#hpHeroForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await savePartialSettings(
      host.querySelector('#hpHeroSaveBtn'),
      {
        hero_eyebrow: String(fd.get('hero_eyebrow') || '').trim(),
        hero_baslik: String(fd.get('hero_baslik') || '').trim(),
        hero_aciklama: String(fd.get('hero_aciklama') || '').trim(),
        hero_cta_primary: String(fd.get('hero_cta_primary') || '').trim(),
        hero_cta_secondary: String(fd.get('hero_cta_secondary') || '').trim(),
        slogan: String(fd.get('slogan') || '').trim(),
      },
      'Üst Hero & Slogan kaydedildi.'
    );
  });

  // 2. Save 4 Stats
  host.querySelector('#hpStatsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {};
    for (let i = 1; i <= 4; i++) {
      payload[`stat_${i}_main`] = String(fd.get(`stat_${i}_main`) || '').trim();
      payload[`stat_${i}_accent`] = String(fd.get(`stat_${i}_accent`) || '').trim();
      payload[`stat_${i}_label`] = String(fd.get(`stat_${i}_label`) || '').trim();
    }
    await savePartialSettings(host.querySelector('#hpStatsSaveBtn'), payload, '4\'lü istatistik kartları kaydedildi.');
  });

  // 3. Save Sustainability
  host.querySelector('#hpSustainForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const readRows = (root) =>
      Array.from(root.querySelectorAll('[data-cmp-row]'))
        .map((r) => ({
          title: r.querySelector('[data-cmp-title]').value.trim(),
          desc: r.querySelector('[data-cmp-desc]').value.trim(),
        }))
        .filter((x) => x.title || x.desc);

    await savePartialSettings(
      host.querySelector('#hpSustainSaveBtn'),
      {
        sustain_tag: String(fd.get('sustain_tag') || '').trim(),
        sustain_title: String(fd.get('sustain_title') || '').trim(),
        sustain_plastic_badge: String(fd.get('sustain_plastic_badge') || '').trim(),
        sustain_plastic_title: String(fd.get('sustain_plastic_title') || '').trim(),
        sustain_plastic_items: JSON.stringify(readRows(plasticList)),
        sustain_eco_badge: String(fd.get('sustain_eco_badge') || '').trim(),
        sustain_eco_title: String(fd.get('sustain_eco_title') || '').trim(),
        sustain_eco_items: JSON.stringify(readRows(ecoList)),
      },
      'Plastik Poşet vs. Nova Pak bölümü kaydedildi.'
    );
  });

  // 4. Save Process Steps
  host.querySelector('#hpProcessForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const steps = Array.from(processList.querySelectorAll('[data-proc-row]'))
      .map((r, idx) => ({
        step: r.querySelector('[data-proc-step]').value.trim() || String(idx + 1).padStart(2, '0'),
        title: r.querySelector('[data-proc-title]').value.trim(),
        desc: r.querySelector('[data-proc-desc]').value.trim(),
      }))
      .filter((x) => x.title || x.desc);

    await savePartialSettings(
      host.querySelector('#hpProcessSaveBtn'),
      {
        process_tag: String(fd.get('process_tag') || '').trim(),
        process_title: String(fd.get('process_title') || '').trim(),
        process_steps: JSON.stringify(steps),
      },
      'Üretim standartları kaydedildi.'
    );
  });

  // 5. Save CTA Banner
  host.querySelector('#hpCtaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await savePartialSettings(
      host.querySelector('#hpCtaSaveBtn'),
      {
        cta_tag: String(fd.get('cta_tag') || '').trim(),
        cta_title: String(fd.get('cta_title') || '').trim(),
        cta_desc: String(fd.get('cta_desc') || '').trim(),
        cta_secondary_btn: String(fd.get('cta_secondary_btn') || '').trim(),
      },
      'İmalatçı CTA bandı kaydedildi.'
    );
  });
}
