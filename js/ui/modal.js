/**
 * Modal & Confirm Dialog dùng chung (ESC / backdrop close, animation transform/opacity)
 */
import { escapeHtml } from './formatters.js';
import { icon } from './icons.js';

let activeCleanup = null;

export function closeModal() {
  if (typeof activeCleanup === 'function') {
    const fn = activeCleanup;
    activeCleanup = null;
    fn();
  }
}

/**
 * Mở modal với nội dung HTML do caller render (caller tự escape dữ liệu người dùng).
 */
export function openModal({ title, bodyHtml, footerHtml = '', size = 'md', onMount } = {}) {
  closeModal();

  const root = document.getElementById('modal-root');
  if (!root) return null;

  const previousActive = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'kv-modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  const sizeClass = size === 'sm' ? 'is-sm' : size === 'lg' ? 'is-lg' : '';
  backdrop.innerHTML = `
    <div class="kv-modal-panel ${sizeClass}">
      <div class="flex items-center justify-between gap-3 px-5 py-4 border-b" style="border-color: var(--kv-border);">
        <h2 class="text-base font-semibold m-0" style="color: var(--kv-text);">${escapeHtml(title || '')}</h2>
        <button type="button" class="kv-btn-icon" data-modal-close aria-label="Đóng hộp thoại">
          ${icon('close', 'w-4 h-4')}
        </button>
      </div>
      <div class="kv-modal-body kv-scroll">${bodyHtml || ''}</div>
      ${footerHtml ? `<div class="flex items-center justify-end gap-2 px-5 py-3.5 border-t" style="border-color: var(--kv-border);">${footerHtml}</div>` : ''}
    </div>
  `;

  root.innerHTML = '';
  root.appendChild(backdrop);

  // Trigger transition on next frame
  requestAnimationFrame(() => {
    backdrop.classList.add('is-open');
    const firstInput = backdrop.querySelector('input, select, textarea, button[data-autofocus]');
    if (firstInput) firstInput.focus();
  });

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  };

  const handleClick = (event) => {
    if (event.target === backdrop || event.target.closest('[data-modal-close]')) {
      closeModal();
    }
  };

  document.addEventListener('keydown', handleKeyDown);
  backdrop.addEventListener('click', handleClick);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  activeCleanup = () => {
    document.removeEventListener('keydown', handleKeyDown);
    backdrop.removeEventListener('click', handleClick);
    document.body.style.overflow = prevOverflow;
    backdrop.classList.remove('is-open');
    setTimeout(() => {
      if (backdrop.parentNode === root) {
        root.removeChild(backdrop);
      }
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    }, 180);
  };

  if (typeof onMount === 'function') {
    onMount(backdrop);
  }

  return backdrop;
}

/**
 * Hộp thoại xác nhận hành động (Xóa, Khôi phục dữ liệu mẫu, Nhập JSON)
 * @returns {Promise<boolean>}
 */
export function confirmDialog({
  title = 'Xác nhận thao tác',
  message = 'Bạn có chắc chắn muốn tiếp tục?',
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const onEsc = (e) => {
      if (e.key === 'Escape' && !settled) {
        settled = true;
        document.removeEventListener('keydown', onEsc);
        resolve(false);
      }
    };
    const finish = (result) => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onEsc);
      closeModal();
      resolve(result);
    };

    const panel = openModal({
      title,
      size: 'sm',
      bodyHtml: `<p class="text-sm leading-relaxed m-0" style="color: var(--kv-text-muted);">${escapeHtml(message)}</p>`,
      footerHtml: `
        <button type="button" class="kv-btn kv-btn-secondary" data-confirm-cancel>${escapeHtml(cancelText)}</button>
        <button type="button" class="kv-btn ${danger ? 'kv-btn-danger' : 'kv-btn-primary'}" data-confirm-ok data-autofocus>${escapeHtml(confirmText)}</button>
      `,
      onMount(backdrop) {
        backdrop.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => finish(false));
        backdrop.querySelector('[data-confirm-ok]')?.addEventListener('click', () => finish(true));
        backdrop.addEventListener('click', (event) => {
          if (event.target === backdrop || event.target.closest('[data-modal-close]')) {
            if (!settled) {
              settled = true;
              document.removeEventListener('keydown', onEsc);
              resolve(false);
            }
          }
        });
        document.addEventListener('keydown', onEsc);
      },
    });

    if (!panel) {
      document.removeEventListener('keydown', onEsc);
      resolve(false);
    }
  });
}
