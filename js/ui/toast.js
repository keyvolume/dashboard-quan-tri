/**
 * Thông báo nhẹ (toast) — tự ẩn sau durationMs, dùng transform/opacity
 */
import { escapeHtml } from './formatters.js';
import { icon } from './icons.js';

export function showToast(message, type = 'success', durationMs = 3200) {
  const root = document.getElementById('toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  const safeType = ['success', 'warning', 'error'].includes(type) ? type : 'success';
  const iconName = safeType === 'success' ? 'check' : 'alert';
  const iconColor = safeType === 'success'
    ? 'var(--kv-success)'
    : safeType === 'warning'
      ? 'var(--kv-warning)'
      : 'var(--kv-danger)';

  toast.className = `kv-toast is-${safeType}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span style="color:${iconColor};flex-shrink:0;margin-top:1px;">${icon(iconName, 'w-4 h-4')}</span>
    <span class="flex-1">${escapeHtml(message)}</span>
    <button type="button" class="kv-btn-icon" style="padding:2px;margin:-2px -4px -2px 0;" aria-label="Đóng thông báo">
      ${icon('close', 'w-3.5 h-3.5')}
    </button>
  `;

  root.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('is-open'));

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    toast.classList.remove('is-open');
    setTimeout(() => {
      if (toast.parentNode === root) root.removeChild(toast);
    }, 200);
  };

  toast.querySelector('button')?.addEventListener('click', dismiss);
  if (durationMs > 0) {
    setTimeout(dismiss, durationMs);
  }
}
