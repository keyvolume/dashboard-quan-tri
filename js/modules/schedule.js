/**
 * Phân hệ 2: Lịch & Công việc (CRUD + phân loại + lọc + hoàn thành 1 chạm)
 */
import { SCHEDULE_CATEGORIES } from '../config.js';
import {
  escapeHtml,
  formatDateVN,
  getTodayIso,
} from '../ui/formatters.js';
import { icon } from '../ui/icons.js';
import { closeModal, confirmDialog, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

export const scheduleModule = {
  id: 'schedule',
  label: 'Lịch & Công việc',
  shortLabel: 'Lịch',
  description: 'Quản lý lịch dạy, công việc vận hành và lịch họp nội bộ KeyVolume Group.',
  route: 'schedule',
  icon: 'calendar',
  order: 20,

  mount(container, { store, params = {} }) {
    const state = {
      category: ['all', 'teaching', 'task', 'meeting'].includes(params.category) ? params.category : 'all',
      status: ['all', 'pending', 'completed'].includes(params.status) ? params.status : 'all',
      query: '',
    };

    function openScheduleForm(existing = null) {
      const isEdit = Boolean(existing);
      const data = existing || {
        title: '',
        category: state.category !== 'all' ? state.category : 'teaching',
        date: getTodayIso(),
        startTime: '18:30',
        endTime: '20:30',
        assignee: '',
        location: '',
        notes: '',
        status: 'pending',
      };

      const bodyHtml = `
        <form id="schedule-form" class="space-y-4" novalidate>
          <div class="hidden rounded-lg px-3 py-2 text-xs font-medium"
               style="background:var(--kv-danger-bg);color:var(--kv-danger);border:1px solid var(--kv-danger-border);"
               data-form-error></div>
          <div>
            <label class="kv-label" for="sch-title">Tiêu đề <span style="color:var(--kv-danger);">*</span></label>
            <input id="sch-title" name="title" type="text" class="kv-input" maxlength="160"
                   placeholder="VD: Dạy lớp KeyVolume Pro - Buổi 5" value="${escapeHtml(data.title)}" required />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="sch-category">Nhóm phân loại</label>
              <select id="sch-category" name="category" class="kv-select">
                <option value="teaching" ${data.category === 'teaching' ? 'selected' : ''}>Lịch dạy</option>
                <option value="task" ${data.category === 'task' ? 'selected' : ''}>Công việc</option>
                <option value="meeting" ${data.category === 'meeting' ? 'selected' : ''}>Họp</option>
              </select>
            </div>
            <div>
              <label class="kv-label" for="sch-date">Ngày <span style="color:var(--kv-danger);">*</span></label>
              <input id="sch-date" name="date" type="date" class="kv-input tabular-nums" value="${escapeHtml(data.date)}" required />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="sch-start">Giờ bắt đầu</label>
              <input id="sch-start" name="startTime" type="time" class="kv-input tabular-nums" value="${escapeHtml(data.startTime)}" />
            </div>
            <div>
              <label class="kv-label" for="sch-end">Giờ kết thúc</label>
              <input id="sch-end" name="endTime" type="time" class="kv-input tabular-nums" value="${escapeHtml(data.endTime)}" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="sch-assignee">Người phụ trách</label>
              <input id="sch-assignee" name="assignee" type="text" class="kv-input" maxlength="100"
                     placeholder="VD: Bùi Trọng Đức" value="${escapeHtml(data.assignee)}" />
            </div>
            <div>
              <label class="kv-label" for="sch-location">Địa điểm / Phòng</label>
              <input id="sch-location" name="location" type="text" class="kv-input" maxlength="160"
                     placeholder="VD: Phòng 01 - Hưng Phú" value="${escapeHtml(data.location)}" />
            </div>
          </div>
          <div>
            <label class="kv-label" for="sch-notes">Ghi chú</label>
            <textarea id="sch-notes" name="notes" rows="2" class="kv-textarea" maxlength="500"
                      placeholder="Ghi chú chuẩn bị...">${escapeHtml(data.notes)}</textarea>
          </div>
        </form>
      `;

      const footerHtml = `
        <button type="button" class="kv-btn kv-btn-secondary" data-modal-close>Hủy</button>
        <button type="submit" form="schedule-form" class="kv-btn kv-btn-primary">${isEdit ? 'Lưu thay đổi' : 'Thêm mới'}</button>
      `;

      openModal({
        title: isEdit ? 'Chỉnh sửa lịch / công việc' : 'Thêm lịch / công việc mới',
        bodyHtml,
        footerHtml,
        onMount(backdrop) {
          const form = backdrop.querySelector('#schedule-form');
          const errBox = backdrop.querySelector('[data-form-error]');
          form?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const fd = new FormData(form);
            const payload = {
              title: String(fd.get('title') || '').trim(),
              category: String(fd.get('category') || 'task'),
              date: String(fd.get('date') || ''),
              startTime: String(fd.get('startTime') || ''),
              endTime: String(fd.get('endTime') || ''),
              assignee: String(fd.get('assignee') || '').trim(),
              location: String(fd.get('location') || '').trim(),
              notes: String(fd.get('notes') || '').trim(),
            };

            try {
              if (isEdit) {
                await store.updateSchedule(existing.id, payload);
                showToast('Đã cập nhật lịch / công việc.', 'success');
              } else {
                await store.addSchedule(payload);
                showToast('Đã thêm lịch / công việc mới.', 'success');
              }
              closeModal();
            } catch (err) {
              if (errBox) {
                errBox.textContent = err.message;
                errBox.classList.remove('hidden');
              }
            }
          });
        },
      });
    }

    function renderList() {
      const listEl = container.querySelector('[data-list-region]');
      const metaEl = container.querySelector('[data-count-meta]');
      if (!listEl) return;

      const todayIso = getTodayIso();
      const items = store.listSchedules(state);
      const allPending = store.listSchedules({ status: 'pending' }).length;

      if (metaEl) {
        metaEl.textContent = `Hiển thị ${items.length} mục · ${allPending} chưa hoàn thành`;
      }

      if (items.length === 0) {
        listEl.innerHTML = `
          <div class="kv-card p-10 text-center">
            <div class="text-sm font-medium mb-1" style="color: var(--kv-text);">Không tìm thấy mục nào phù hợp</div>
            <p class="text-xs mb-4 mt-0" style="color: var(--kv-text-muted);">Thử đổi bộ lọc hoặc thêm mới lịch dạy, công việc, cuộc họp.</p>
            <div class="flex items-center justify-center gap-2">
              <button type="button" class="kv-btn kv-btn-secondary" data-action="clear-filters">Xóa bộ lọc</button>
              <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">${icon('plus', 'w-4 h-4')} Thêm mới</button>
            </div>
          </div>
        `;
        return;
      }

      const rows = items
        .map((item) => {
          const cat = SCHEDULE_CATEGORIES[item.category] || SCHEDULE_CATEGORIES.task;
          const isDone = item.status === 'completed';
          const isToday = !isDone && item.date === todayIso;
          const timeStr = item.startTime
            ? `${item.startTime}${item.endTime ? `–${item.endTime}` : ''}`
            : 'Cả ngày';

          return `
            <div class="flex items-start gap-3 p-4 border-b last:border-b-0 transition-opacity"
                 style="border-color: var(--kv-border); ${isDone ? 'opacity:0.68;' : ''}">
              <button type="button"
                      class="kv-check-btn mt-0.5 ${isDone ? 'is-checked' : ''}"
                      data-action="toggle-status"
                      data-id="${escapeHtml(item.id)}"
                      aria-label="${isDone ? 'Đánh dấu chưa hoàn thành' : 'Đánh dấu hoàn thành'}"
                      title="${isDone ? 'Bấm để mở lại' : 'Bấm để hoàn thành'}">
                ${isDone ? icon('check', 'w-3.5 h-3.5') : ''}
              </button>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5 mb-1">
                  <span class="kv-badge ${cat.badgeClass}">${escapeHtml(cat.label)}</span>
                  ${isToday ? `<span class="kv-badge kv-badge-accent">Hôm nay</span>` : ''}
                  ${isDone ? `<span class="kv-badge kv-badge-success">Đã hoàn thành</span>` : ''}
                </div>
                <div class="text-sm font-semibold ${isDone ? 'line-through' : ''}" style="color: var(--kv-text);">
                  ${escapeHtml(item.title)}
                </div>
                <div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums" style="color: var(--kv-text-muted);">
                  <span>${escapeHtml(formatDateVN(item.date))} · ${escapeHtml(timeStr)}</span>
                  ${item.assignee ? `<span>Phụ trách: <strong style="color:var(--kv-text);font-weight:500;">${escapeHtml(item.assignee)}</strong></span>` : ''}
                  ${item.location ? `<span>Địa điểm: ${escapeHtml(item.location)}</span>` : ''}
                </div>
                ${item.notes ? `<div class="mt-1 text-xs" style="color: var(--kv-text-muted);">${escapeHtml(item.notes)}</div>` : ''}
              </div>

              <div class="flex items-center gap-1 shrink-0">
                <button type="button" class="kv-btn-icon" data-action="edit-item" data-id="${escapeHtml(item.id)}" title="Sửa" aria-label="Sửa mục lịch">
                  ${icon('edit', 'w-4 h-4')}
                </button>
                <button type="button" class="kv-btn-icon is-danger" data-action="delete-item" data-id="${escapeHtml(item.id)}" title="Xóa" aria-label="Xóa mục lịch">
                  ${icon('trash', 'w-4 h-4')}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      listEl.innerHTML = `<div class="kv-card overflow-hidden">${rows}</div>`;
    }

    function syncFilterChips() {
      container.querySelectorAll('[data-filter-category]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-filter-category') === state.category);
      });
      const statusSel = container.querySelector('[data-filter-status]');
      if (statusSel) statusSel.value = state.status;
    }

    container.innerHTML = `
      <div class="kv-page-enter space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight m-0" style="color: var(--kv-text);">Lịch & Công việc</h1>
            <p class="text-sm mt-1 mb-0" style="color: var(--kv-text-muted);" data-count-meta></p>
          </div>
          <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">
            ${icon('plus', 'w-4 h-4')}
            <span>Thêm mới</span>
          </button>
        </div>

        <!-- Filters -->
        <div class="kv-card p-4 space-y-3">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo nhóm">
            <button type="button" class="kv-chip" data-filter-category="all">Tất cả</button>
            <button type="button" class="kv-chip" data-filter-category="teaching">Lịch dạy</button>
            <button type="button" class="kv-chip" data-filter-category="task">Công việc</button>
            <button type="button" class="kv-chip" data-filter-category="meeting">Họp</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2 relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--kv-text-muted);">
                ${icon('search', 'w-4 h-4')}
              </span>
              <input type="search" class="kv-input" style="padding-left:36px;"
                     placeholder="Tìm theo tiêu đề, người phụ trách, địa điểm..."
                     data-filter-query />
            </div>
            <div>
              <select class="kv-select" data-filter-status aria-label="Lọc theo trạng thái">
                <option value="all">Tất cả trạng thái</option>
                <option value="pending">Chưa hoàn thành</option>
                <option value="completed">Đã hoàn thành</option>
              </select>
            </div>
          </div>
        </div>

        <div data-list-region></div>
      </div>
    `;

    syncFilterChips();
    renderList();

    container.querySelector('[data-filter-query]')?.addEventListener('input', (event) => {
      state.query = event.target.value;
      renderList();
    });

    container.querySelector('[data-filter-status]')?.addEventListener('change', (event) => {
      state.status = event.target.value;
      renderList();
    });

    const handleContainerClick = async (event) => {
      const catBtn = event.target.closest('[data-filter-category]');
      if (catBtn) {
        state.category = catBtn.getAttribute('data-filter-category');
        syncFilterChips();
        renderList();
        return;
      }

      const actionBtn = event.target.closest('[data-action]');
      if (!actionBtn) return;
      const action = actionBtn.getAttribute('data-action');
      const id = actionBtn.getAttribute('data-id');

      if (action === 'add-item') {
        openScheduleForm(null);
      } else if (action === 'clear-filters') {
        state.category = 'all';
        state.status = 'all';
        state.query = '';
        const qInput = container.querySelector('[data-filter-query]');
        if (qInput) qInput.value = '';
        syncFilterChips();
        renderList();
      } else if (action === 'toggle-status' && id) {
        try {
          const updated = await store.toggleScheduleStatus(id);
          showToast(
            updated.status === 'completed' ? 'Đã đánh dấu hoàn thành.' : 'Đã mở lại công việc.',
            'success'
          );
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else if (action === 'edit-item' && id) {
        const existing = store.getState().schedules.find((s) => s.id === id);
        if (existing) openScheduleForm(existing);
      } else if (action === 'delete-item' && id) {
        const existing = store.getState().schedules.find((s) => s.id === id);
        const ok = await confirmDialog({
          title: 'Xóa lịch / công việc',
          message: `Bạn có chắc muốn xóa "${existing?.title || 'mục này'}"? Thao tác này không thể hoàn tác.`,
          confirmText: 'Xóa',
          danger: true,
        });
        if (ok) {
          try {
            await store.deleteSchedule(id);
            showToast('Đã xóa mục lịch / công việc.', 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      }
    };

    container.addEventListener('click', handleContainerClick);
    const unsubscribe = store.subscribe(renderList);
    return () => {
      unsubscribe();
      container.removeEventListener('click', handleContainerClick);
    };
  },
};
