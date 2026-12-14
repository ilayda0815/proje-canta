/**
 * Nova Pak Admin Panel — Arayüz Yardımcıları (Toast, Modal, Onay, Yükleme, Biçimlendirme)
 */

import { api } from './api.js';

const trIntFmt = new Intl.NumberFormat('tr-TR');
const trPriceFmt = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNumber(val) {
  const n = Number(val ?? 0);
  return Number.isFinite(n) ? trIntFmt.format(n) : '0';
}

export function formatPrice(val) {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n) || n <= 0) return 'Teklif';
  return `${trPriceFmt.format(n)} ₺`;
}

export function formatDateTime(raw) {
  if (!raw) return '—';
  const iso = raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(raw);
  return new Intl.DateTimeFormat('tr-TR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(d);
}

export function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  while (container.children.length >= 3) {
    container.firstElementChild.remove();
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span>${esc(message)}</span>
    <button type="button" class="toast__close" aria-label="Kapat">&times;</button>
  `;

  const remove = () => {
    if (toast.parentNode) toast.remove();
  };

  toast.querySelector('.toast__close').addEventListener('click', remove);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(remove, duration);
  }
}

export function setButtonLoading(btn, loading, loadingLabel) {
  if (!btn) return;
  const textEl = btn.querySelector('.btn__text');
  if (loading) {
    if (textEl && !btn.dataset.origText) {
      btn.dataset.origText = textEl.textContent;
    }
    if (textEl && loadingLabel) {
      textEl.textContent = loadingLabel;
    }
    btn.classList.add('is-loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('is-loading');
    btn.disabled = false;
    if (textEl && btn.dataset.origText) {
      textEl.textContent = btn.dataset.origText;
    }
  }
}

// -----------------------------------------------------------------------------
// Modal Yönetimi
// -----------------------------------------------------------------------------
const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalCloseBtn = document.getElementById('modalCloseBtn');

export function openModal(title, html) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalOverlay.classList.remove('is-hidden');
  document.body.style.overflow = 'hidden';
  return modalBody;
}

export function closeModal() {
  modalOverlay.classList.add('is-hidden');
  modalBody.innerHTML = '';
  document.body.style.overflow = '';
}

if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
if (modalOverlay) {
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
}

// -----------------------------------------------------------------------------
// Onay (Silme) Penceresi
// -----------------------------------------------------------------------------
const confirmOverlay = document.getElementById('confirmOverlay');
const confirmTitle = document.getElementById('confirmTitle');
const confirmMessage = document.getElementById('confirmMessage');
const confirmOkBtn = document.getElementById('confirmOkBtn');
const confirmCancelBtn = document.getElementById('confirmCancelBtn');
const confirmCloseBtn = document.getElementById('confirmCloseBtn');

let pendingConfirmResolve = null;

function resolveConfirm(answer) {
  confirmOverlay.classList.add('is-hidden');
  document.body.style.overflow = '';
  const fn = pendingConfirmResolve;
  pendingConfirmResolve = null;
  if (fn) fn(answer);
}

if (confirmOkBtn) confirmOkBtn.addEventListener('click', () => resolveConfirm(true));
if (confirmCancelBtn) confirmCancelBtn.addEventListener('click', () => resolveConfirm(false));
if (confirmCloseBtn) confirmCloseBtn.addEventListener('click', () => resolveConfirm(false));
if (confirmOverlay) {
  confirmOverlay.addEventListener('click', (e) => {
    if (e.target === confirmOverlay) resolveConfirm(false);
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!confirmOverlay.classList.contains('is-hidden')) {
      resolveConfirm(false);
    } else if (!modalOverlay.classList.contains('is-hidden')) {
      closeModal();
    }
  }
});

export function confirmAction(message, { title = 'Silme Onayı', confirmText = 'Evet, Sil' } = {}) {
  confirmTitle.textContent = title;
  confirmMessage.textContent = message;
  const txt = confirmOkBtn.querySelector('.btn__text');
  if (txt) txt.textContent = confirmText;
  confirmOverlay.classList.remove('is-hidden');
  document.body.style.overflow = 'hidden';
  return new Promise((resolve) => {
    pendingConfirmResolve = resolve;
  });
}

// -----------------------------------------------------------------------------
// R2 Görsel Yükleme + Canlı Önizleme Yardımcı Bağlayıcı
// -----------------------------------------------------------------------------
export function bindImageUpload({ fileInput, urlInput, previewImg, uploadBtn }) {
  const updatePreview = (url) => {
    const clean = String(url || '').trim();
    if (!previewImg) return;
    if (clean) {
      previewImg.src = clean;
      previewImg.classList.remove('is-hidden');
    } else {
      previewImg.removeAttribute('src');
      previewImg.classList.add('is-hidden');
    }
  };

  if (urlInput) {
    updatePreview(urlInput.value);
    urlInput.addEventListener('input', () => updatePreview(urlInput.value));
  }

  if (fileInput) {
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files?.[0];
      if (!file) return;

      const labelBtn = uploadBtn || fileInput.closest('.upload-btn');
      setButtonLoading(labelBtn, true, 'Yükleniyor...');
      try {
        const res = await api.uploadImage(file);
        if (urlInput) urlInput.value = res.url;
        updatePreview(res.url);
        showToast('Görsel R2 deposuna başarıyla yüklendi.', 'success');
      } catch (err) {
        showToast(err.message || 'Görsel yüklenemedi.', 'error');
      } finally {
        setButtonLoading(labelBtn, false);
        fileInput.value = '';
      }
    });
  }
}
