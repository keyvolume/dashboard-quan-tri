/**
 * Application Shell: Sidebar cố định (Desktop >= 1024px) & Topbar + Slide-over Drawer (Mobile)
 */
import { APP_SHORT_NAME, ORG_NAME } from '../config.js';
import { escapeHtml } from './formatters.js';
import { icon } from './icons.js?v=8';

export function mountLayout(rootEl, { modules, boardLessons = [], onNavigate, onExport, onImportFile, onReset, onDeleteBoardLesson }) {
  const navLinksHtml = modules
    .map(
      (mod) => `
      <a href="#${escapeHtml(mod.route)}"
         class="kv-nav-item"
         data-nav-route="${escapeHtml(mod.route)}">
        <span class="shrink-0">${icon(mod.icon, 'w-4 h-4')}</span>
        <span class="truncate">${escapeHtml(mod.label)}</span>
      </a>`
    )
    .join('');

  rootEl.innerHTML = `
    <div class="kv-shell">
      <!-- Backdrop mobile drawer -->
      <div class="kv-drawer-backdrop" data-drawer-backdrop aria-hidden="true"></div>

      <!-- Sidebar -->
      <aside class="kv-sidebar" data-sidebar aria-label="Điều hướng chính">
        <div class="px-5 py-5 border-b flex items-center justify-between gap-2" style="border-color: var(--kv-border);">
          <div class="min-w-0">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white font-bold text-sm"
                   style="background-color: var(--kv-accent);">KV</div>
              <div class="min-w-0">
                <div class="text-sm font-bold tracking-tight truncate" style="color: var(--kv-text);">${escapeHtml(APP_SHORT_NAME)}</div>
                <div class="text-[11px] truncate" style="color: var(--kv-text-muted);">${escapeHtml(ORG_NAME)}</div>
              </div>
            </div>
          </div>
          <button type="button" class="kv-btn-icon lg:hidden" data-drawer-close aria-label="Đóng menu">
            ${icon('close', 'w-4 h-4')}
          </button>
        </div>

        <nav class="flex-1 p-3 space-y-1 overflow-y-auto kv-scroll" aria-label="Phân hệ">
          <div class="px-3 pt-1 pb-1.5 text-[11px] font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">
            Phân hệ nội bộ
          </div>
          ${navLinksHtml}
          <div class="px-3 pt-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">
            Công cụ giảng dạy
          </div>
          <a href="./tools/vector-candle/index.html"
             target="_blank"
             rel="noopener noreferrer"
             class="kv-nav-item"
             data-external-tool>
            <span class="shrink-0">${icon('candlestick', 'w-4 h-4')}</span>
            <span class="truncate flex-1">Bảng phân tích nến</span>
            <span class="shrink-0 opacity-60">${icon('externalLink', 'w-3.5 h-3.5')}</span>
          </a>
          <div class="ml-3.5 pl-2.5 mt-1 space-y-0.5 border-l" style="border-color: var(--kv-border);" data-board-lessons></div>
        </nav>

        <div class="p-3 border-t space-y-1.5" style="border-color: var(--kv-border); background-color: var(--kv-surface-subtle);">
          <div class="px-2 pt-0.5 pb-1 text-[11px] font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">
            Sao lưu & Dữ liệu
          </div>
          <button type="button" class="kv-nav-item" style="padding:8px 10px;font-size:0.8125rem;" data-action="export-json">
            ${icon('download', 'w-4 h-4')}
            <span>Xuất JSON</span>
          </button>
          <button type="button" class="kv-nav-item" style="padding:8px 10px;font-size:0.8125rem;" data-action="import-json">
            ${icon('upload', 'w-4 h-4')}
            <span>Nhập JSON</span>
          </button>
          <button type="button" class="kv-nav-item" style="padding:8px 10px;font-size:0.8125rem;color:var(--kv-danger);" data-action="reset-seed">
            ${icon('reset', 'w-4 h-4')}
            <span>Khôi phục dữ liệu mẫu</span>
          </button>
          <input type="file" accept=".json,application/json" class="hidden" data-import-input />
          <div class="px-2 pt-2 text-[11px]" style="color: var(--kv-text-muted);">
            Lưu trữ: <strong style="color: var(--kv-text);">localStorage</strong> · v1.6
          </div>
        </div>
      </aside>

      <!-- Main column -->
      <div class="kv-main-wrap">
        <header class="kv-mobile-topbar">
          <button type="button" class="kv-btn-icon" data-drawer-open aria-label="Mở menu điều hướng">
            ${icon('menu', 'w-5 h-5')}
          </button>
          <div class="text-sm font-bold truncate" style="color: var(--kv-text);" data-mobile-title>${escapeHtml(APP_SHORT_NAME)}</div>
          <div class="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs"
               style="background-color: var(--kv-accent);">KV</div>
        </header>

        <main class="kv-content" data-view-container>
          <!-- Module content mounts here -->
        </main>
      </div>
    </div>
  `;

  const sidebar = rootEl.querySelector('[data-sidebar]');
  const backdrop = rootEl.querySelector('[data-drawer-backdrop]');
  const viewContainer = rootEl.querySelector('[data-view-container]');
  const mobileTitle = rootEl.querySelector('[data-mobile-title]');
  const importInput = rootEl.querySelector('[data-import-input]');
  const boardLessonsEl = rootEl.querySelector('[data-board-lessons]');

  function renderBoardLessons(lessons = []) {
    if (!boardLessonsEl) return;
    if (!Array.isArray(lessons) || lessons.length === 0) {
      boardLessonsEl.innerHTML = `<div class="px-2 py-1 text-[11px]" style="color: var(--kv-text-muted);">Chưa có bài lưu</div>`;
      return;
    }

    boardLessonsEl.innerHTML = lessons
      .map(
        (item) => `
        <div class="flex items-center gap-1 group">
          <a href="./tools/vector-candle/index.html?lesson=${encodeURIComponent(item.id)}"
             target="_blank"
             rel="noopener noreferrer"
             class="flex-1 min-w-0 flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-medium hover:bg-[#F3EDE0] transition-colors"
             style="color: var(--kv-text);"
             title="${escapeHtml(item.title)}"
             data-external-tool>
            ${icon('fileText', 'w-3.5 h-3.5 shrink-0 opacity-60')}
            <span class="truncate flex-1">${escapeHtml(item.title)}</span>
            <span class="shrink-0 text-[10px] tabular-nums" style="color: var(--kv-text-muted);">${Number(item.itemCount) || 0}</span>
          </a>
          <button type="button"
                  class="shrink-0 p-1 rounded opacity-40 hover:opacity-100 transition-opacity"
                  style="color: var(--kv-danger);"
                  title="Xóa bài đã lưu"
                  aria-label="Xóa bài ${escapeHtml(item.title)}"
                  data-delete-board-lesson="${escapeHtml(item.id)}"
                  data-lesson-title="${escapeHtml(item.title)}">
            ${icon('trash', 'w-3.5 h-3.5')}
          </button>
        </div>`
      )
      .join('');

    boardLessonsEl.querySelectorAll('[data-external-tool]').forEach((el) => {
      el.addEventListener('click', () => {
        closeDrawer();
      });
    });

    boardLessonsEl.querySelectorAll('[data-delete-board-lesson]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        const id = btn.getAttribute('data-delete-board-lesson');
        const title = btn.getAttribute('data-lesson-title') || '';
        if (id && typeof onDeleteBoardLesson === 'function') {
          onDeleteBoardLesson(id, title);
        }
      });
    });
  }

  renderBoardLessons(boardLessons);

  function openDrawer() {
    sidebar?.classList.add('is-open');
    backdrop?.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    sidebar?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  rootEl.querySelector('[data-drawer-open]')?.addEventListener('click', openDrawer);
  rootEl.querySelector('[data-drawer-close]')?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar?.classList.contains('is-open')) {
      closeDrawer();
    }
  });

  rootEl.querySelectorAll('[data-nav-route]').forEach((el) => {
    el.addEventListener('click', (event) => {
      event.preventDefault();
      const route = el.getAttribute('data-nav-route');
      closeDrawer();
      if (typeof onNavigate === 'function') onNavigate(route);
    });
  });

  rootEl.querySelectorAll('[data-external-tool]').forEach((el) => {
    el.addEventListener('click', () => {
      closeDrawer();
    });
  });

  rootEl.querySelector('[data-action="export-json"]')?.addEventListener('click', () => {
    closeDrawer();
    if (typeof onExport === 'function') onExport();
  });

  rootEl.querySelector('[data-action="import-json"]')?.addEventListener('click', () => {
    closeDrawer();
    if (importInput) {
      importInput.value = '';
      importInput.click();
    }
  });

  importInput?.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    if (file && typeof onImportFile === 'function') {
      onImportFile(file);
    }
    importInput.value = '';
  });

  rootEl.querySelector('[data-action="reset-seed"]')?.addEventListener('click', () => {
    closeDrawer();
    if (typeof onReset === 'function') onReset();
  });

  function setActiveRoute(route, label) {
    rootEl.querySelectorAll('[data-nav-route]').forEach((el) => {
      const isMatch = el.getAttribute('data-nav-route') === route;
      el.classList.toggle('is-active', isMatch);
      if (isMatch) {
        el.setAttribute('aria-current', 'page');
      } else {
        el.removeAttribute('aria-current');
      }
    });
    if (mobileTitle && label) {
      mobileTitle.textContent = label;
    }
  }

  return {
    viewContainer,
    setActiveRoute,
    closeDrawer,
    renderBoardLessons,
  };
}
