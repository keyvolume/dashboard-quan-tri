/**
 * Phân hệ 4: Hóa đơn & Chi phí định kỳ (điện, nước, internet, thuê VP, BHXH Cơ sở Hưng Phú, thuế...)
 */
import { BILL_CATEGORIES, BILL_RECURRENCES, DUE_SOON_DAYS } from '../config.js';
import {
  escapeHtml,
  formatDateVN,
  formatDueDeltaLabel,
  formatVND,
  getBillDueState,
  getCurrentMonth,
  getTodayIso,
} from '../ui/formatters.js';
import { icon } from '../ui/icons.js';
import { closeModal, confirmDialog, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

export const billsModule = {
  id: 'bills',
  label: 'Hóa đơn định kỳ',
  shortLabel: 'Hóa đơn',
  description: 'Theo dõi lịch đóng tiền điện, nước, internet, thuê văn phòng, BHXH Cơ sở Hưng Phú và thuế.',
  route: 'bills',
  icon: 'receipt',
  order: 40,

  mount(container, { store, params = {} }) {
    const state = {
      status: ['all', 'attention', 'unpaid', 'paid'].includes(params.status) ? params.status : 'all',
      category: ['all', ...Object.keys(BILL_CATEGORIES)].includes(params.category) ? params.category : 'all',
      query: '',
    };

    function openBillForm(existing = null) {
      const isEdit = Boolean(existing);
      const data = existing || {
        name: '',
        category: state.category !== 'all' ? state.category : 'utilities',
        billingMonth: getCurrentMonth(),
        dueDate: getTodayIso(),
        recurrence: 'monthly',
        expectedAmount: 0,
        actualAmount: '',
        provider: '',
        notes: '',
        status: 'unpaid',
      };

      const categoryOpts = Object.entries(BILL_CATEGORIES)
        .map(([key, meta]) => `<option value="${key}" ${data.category === key ? 'selected' : ''}>${escapeHtml(meta.label)}</option>`)
        .join('');
      const recurrenceOpts = Object.entries(BILL_RECURRENCES)
        .map(([key, label]) => `<option value="${key}" ${data.recurrence === key ? 'selected' : ''}>${escapeHtml(label)}</option>`)
        .join('');

      const bodyHtml = `
        <form id="bill-form" class="space-y-4" novalidate>
          <div class="hidden rounded-lg px-3 py-2 text-xs font-medium"
               style="background:var(--kv-danger-bg);color:var(--kv-danger);border:1px solid var(--kv-danger-border);"
               data-form-error></div>
          <div>
            <label class="kv-label" for="bill-name">Tên hóa đơn / chi phí <span style="color:var(--kv-danger);">*</span></label>
            <input id="bill-name" name="name" type="text" class="kv-input" maxlength="160"
                   placeholder="VD: BHXH Cơ sở Hưng Phú" value="${escapeHtml(data.name)}" required />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="bill-category">Danh mục</label>
              <select id="bill-category" name="category" class="kv-select">${categoryOpts}</select>
            </div>
            <div>
              <label class="kv-label" for="bill-recurrence">Chu kỳ lặp</label>
              <select id="bill-recurrence" name="recurrence" class="kv-select">${recurrenceOpts}</select>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="bill-month">Kỳ hóa đơn <span style="color:var(--kv-danger);">*</span></label>
              <input id="bill-month" name="billingMonth" type="month" class="kv-input tabular-nums" value="${escapeHtml(data.billingMonth)}" required />
            </div>
            <div>
              <label class="kv-label" for="bill-due">Ngày đến hạn <span style="color:var(--kv-danger);">*</span></label>
              <input id="bill-due" name="dueDate" type="date" class="kv-input tabular-nums" value="${escapeHtml(data.dueDate)}" required />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="bill-expected">Số tiền dự kiến (₫) <span style="color:var(--kv-danger);">*</span></label>
              <input id="bill-expected" name="expectedAmount" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     value="${Number(data.expectedAmount) || 0}" required />
            </div>
            <div>
              <label class="kv-label" for="bill-actual">Số tiền thực tế (₫)</label>
              <input id="bill-actual" name="actualAmount" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     placeholder="Để trống nếu chưa đóng"
                     value="${data.actualAmount === null || data.actualAmount === undefined ? '' : escapeHtml(data.actualAmount)}" />
            </div>
          </div>
          <div>
            <label class="kv-label" for="bill-provider">Đơn vị / Nhà cung cấp</label>
            <input id="bill-provider" name="provider" type="text" class="kv-input" maxlength="120"
                   placeholder="VD: BHXH Quận 8, EVN HCMC..." value="${escapeHtml(data.provider)}" />
          </div>
          <div>
            <label class="kv-label" for="bill-notes">Ghi chú</label>
            <textarea id="bill-notes" name="notes" rows="2" class="kv-textarea" maxlength="500"
                      placeholder="Mã khách hàng, hạn nộp...">${escapeHtml(data.notes)}</textarea>
          </div>
        </form>
      `;

      const footerHtml = `
        <button type="button" class="kv-btn kv-btn-secondary" data-modal-close>Hủy</button>
        <button type="submit" form="bill-form" class="kv-btn kv-btn-primary">${isEdit ? 'Lưu thay đổi' : 'Thêm hóa đơn'}</button>
      `;

      openModal({
        title: isEdit ? 'Chỉnh sửa hóa đơn định kỳ' : 'Thêm hóa đơn định kỳ mới',
        bodyHtml,
        footerHtml,
        onMount(backdrop) {
          const form = backdrop.querySelector('#bill-form');
          const errBox = backdrop.querySelector('[data-form-error]');
          form?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const fd = new FormData(form);
            const rawActual = String(fd.get('actualAmount') || '').trim();
            const payload = {
              name: String(fd.get('name') || '').trim(),
              category: String(fd.get('category') || 'other'),
              recurrence: String(fd.get('recurrence') || 'monthly'),
              billingMonth: String(fd.get('billingMonth') || ''),
              dueDate: String(fd.get('dueDate') || ''),
              expectedAmount: fd.get('expectedAmount') === '' ? '' : Number(fd.get('expectedAmount')),
              actualAmount: rawActual === '' ? null : Number(rawActual),
              provider: String(fd.get('provider') || '').trim(),
              notes: String(fd.get('notes') || '').trim(),
            };

            try {
              if (isEdit) {
                await store.updateBill(existing.id, payload);
                showToast('Đã cập nhật hóa đơn định kỳ.', 'success');
              } else {
                await store.addBill(payload);
                showToast('Đã thêm hóa đơn định kỳ mới.', 'success');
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

    function renderData() {
      const summaryEl = container.querySelector('[data-summary-region]');
      const listEl = container.querySelector('[data-list-region]');
      if (!summaryEl || !listEl) return;

      const todayIso = getTodayIso();
      const items = store.listBills({ ...state, todayIso, dueSoonDays: DUE_SOON_DAYS });
      const summary = store.getBillsSummary(items, todayIso, DUE_SOON_DAYS);

      summaryEl.innerHTML = `
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Tổng dự kiến (tập lọc)</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-text);">${escapeHtml(formatVND(summary.expectedTotal))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">${items.length} khoản chi</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Đã thực chi</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-success);">${escapeHtml(formatVND(summary.actualPaidTotal))}</div>
          <div class="text-xs mt-1" style="color: var(--kv-text-muted);">Đã đánh dấu Đã đóng</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Chưa đóng (dự kiến)</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: ${summary.overdueCount > 0 ? 'var(--kv-danger)' : 'var(--kv-warning)'};">${escapeHtml(formatVND(summary.unpaidExpectedTotal))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">
            Quá hạn: <strong style="color:var(--kv-danger);">${summary.overdueCount}</strong> · Sắp hạn: <strong style="color:var(--kv-warning);">${summary.dueSoonCount}</strong>
          </div>
        </div>
      `;

      if (items.length === 0) {
        listEl.innerHTML = `
          <div class="kv-card p-10 text-center">
            <div class="text-sm font-medium mb-1" style="color: var(--kv-text);">Không có hóa đơn nào khớp bộ lọc</div>
            <p class="text-xs mb-4 mt-0" style="color: var(--kv-text-muted);">Thử chọn bộ lọc khác hoặc thêm hóa đơn định kỳ mới.</p>
            <div class="flex items-center justify-center gap-2">
              <button type="button" class="kv-btn kv-btn-secondary" data-action="clear-filters">Xóa bộ lọc</button>
              <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">${icon('plus', 'w-4 h-4')} Thêm hóa đơn</button>
            </div>
          </div>
        `;
        return;
      }

      const rows = items
        .map((bill) => {
          const cat = BILL_CATEGORIES[bill.category] || BILL_CATEGORIES.other;
          const dueState = getBillDueState(bill, todayIso, DUE_SOON_DAYS);
          const isPaid = bill.status === 'paid';
          const deltaLabel = formatDueDeltaLabel(bill.dueDate, todayIso);

          let dueBadge = '';
          if (dueState === 'overdue') {
            dueBadge = `<span class="kv-badge kv-badge-danger">Quá hạn</span>`;
          } else if (dueState === 'due_soon') {
            dueBadge = `<span class="kv-badge kv-badge-warning">Sắp đến hạn</span>`;
          }

          return `
            <tr>
              <td>
                <div class="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span class="font-semibold" style="color: var(--kv-text);">${escapeHtml(bill.name)}</span>
                  ${dueBadge}
                </div>
                <div class="text-xs" style="color: var(--kv-text-muted);">
                  ${escapeHtml(bill.provider || 'Chưa ghi đơn vị')} · ${escapeHtml(BILL_RECURRENCES[bill.recurrence] || bill.recurrence)}
                </div>
              </td>
              <td>
                <span class="kv-badge ${cat.badgeClass}">${escapeHtml(cat.label)}</span>
              </td>
              <td class="tabular-nums">
                <div class="font-medium" style="color: var(--kv-text);">${escapeHtml(formatDateVN(bill.dueDate))}</div>
                <div class="text-xs" style="color: ${dueState === 'overdue' ? 'var(--kv-danger)' : dueState === 'due_soon' ? 'var(--kv-warning)' : 'var(--kv-text-muted)'};">
                  ${isPaid ? 'Đã thanh toán' : escapeHtml(deltaLabel)}
                </div>
              </td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(bill.expectedAmount))}</td>
              <td class="text-right tabular-nums font-medium" style="color: ${bill.actualAmount !== null ? 'var(--kv-text)' : 'var(--kv-text-muted)'};">
                ${bill.actualAmount !== null ? escapeHtml(formatVND(bill.actualAmount)) : '—'}
              </td>
              <td class="text-center">
                <button type="button"
                        class="kv-badge kv-status-toggle ${isPaid ? 'kv-badge-success' : dueState === 'overdue' ? 'kv-badge-danger' : 'kv-badge-warning'}"
                        data-action="toggle-status"
                        data-id="${escapeHtml(bill.id)}"
                        title="Bấm để đổi trạng thái đóng tiền">
                  ${isPaid ? `${icon('check', 'w-3 h-3')} Đã đóng` : 'Chưa đóng'}
                </button>
              </td>
              <td class="text-right">
                <div class="inline-flex items-center gap-0.5">
                  <button type="button" class="kv-btn-icon" data-action="edit-item" data-id="${escapeHtml(bill.id)}" title="Sửa" aria-label="Sửa hóa đơn">
                    ${icon('edit', 'w-4 h-4')}
                  </button>
                  <button type="button" class="kv-btn-icon is-danger" data-action="delete-item" data-id="${escapeHtml(bill.id)}" title="Xóa" aria-label="Xóa hóa đơn">
                    ${icon('trash', 'w-4 h-4')}
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      listEl.innerHTML = `
        <div class="kv-card overflow-hidden">
          <div class="kv-table-wrap kv-scroll">
            <table class="kv-table" style="min-width: 820px;">
              <thead>
                <tr>
                  <th>Khoản chi / Hóa đơn</th>
                  <th>Danh mục</th>
                  <th>Hạn đóng</th>
                  <th class="text-right">Dự kiến</th>
                  <th class="text-right">Thực tế</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="px-4 py-2.5 text-xs border-t" style="border-color: var(--kv-border); background: var(--kv-surface-subtle); color: var(--kv-text-muted);">
            Mẹo: Khi bấm chuyển sang <strong>Đã đóng</strong> mà ô Thực tế đang trống, hệ thống tự động điền theo số Dự kiến (vẫn sửa lại được sau).
          </div>
        </div>
      `;
    }

    function syncFilterControls() {
      container.querySelectorAll('[data-filter-status]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-filter-status') === state.status);
      });
      const catSel = container.querySelector('[data-filter-category]');
      if (catSel) catSel.value = state.category;
    }

    const categoryFilterOpts = Object.entries(BILL_CATEGORIES)
      .map(([k, m]) => `<option value="${k}">${escapeHtml(m.label)}</option>`)
      .join('');

    container.innerHTML = `
      <div class="kv-page-enter space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight m-0" style="color: var(--kv-text);">Hóa đơn & Chi phí định kỳ</h1>
            <p class="text-sm mt-1 mb-0" style="color: var(--kv-text-muted);">Theo dõi điện, nước, internet, thuê văn phòng, BHXH Cơ sở Hưng Phú, thuế...</p>
          </div>
          <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">
            ${icon('plus', 'w-4 h-4')}
            <span>Thêm hóa đơn</span>
          </button>
        </div>

        <section class="grid grid-cols-1 sm:grid-cols-3 gap-4" data-summary-region aria-label="Tổng hợp hóa đơn"></section>

        <div class="kv-card p-4 space-y-3">
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái">
            <button type="button" class="kv-chip" data-filter-status="all">Tất cả</button>
            <button type="button" class="kv-chip" data-filter-status="attention">Cần chú ý (Quá hạn / Sắp hạn)</button>
            <button type="button" class="kv-chip" data-filter-status="unpaid">Chưa đóng</button>
            <button type="button" class="kv-chip" data-filter-status="paid">Đã đóng</button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2 relative">
              <span class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--kv-text-muted);">
                ${icon('search', 'w-4 h-4')}
              </span>
              <input type="search" class="kv-input" style="padding-left:36px;"
                     placeholder="Tìm theo tên hóa đơn, nhà cung cấp..." data-filter-query />
            </div>
            <div>
              <select class="kv-select" data-filter-category aria-label="Lọc theo danh mục">
                <option value="all">Tất cả danh mục</option>
                ${categoryFilterOpts}
              </select>
            </div>
          </div>
        </div>

        <div data-list-region></div>
      </div>
    `;

    syncFilterControls();
    renderData();

    container.querySelector('[data-filter-query]')?.addEventListener('input', (event) => {
      state.query = event.target.value;
      renderData();
    });
    container.querySelector('[data-filter-category]')?.addEventListener('change', (event) => {
      state.category = event.target.value;
      renderData();
    });

    const handleContainerClick = async (event) => {
      const statusBtn = event.target.closest('[data-filter-status]');
      if (statusBtn) {
        state.status = statusBtn.getAttribute('data-filter-status');
        syncFilterControls();
        renderData();
        return;
      }

      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'add-item') {
        openBillForm(null);
      } else if (action === 'clear-filters') {
        state.status = 'all';
        state.category = 'all';
        state.query = '';
        const qInput = container.querySelector('[data-filter-query]');
        if (qInput) qInput.value = '';
        syncFilterControls();
        renderData();
      } else if (action === 'toggle-status' && id) {
        try {
          const updated = await store.toggleBillStatus(id);
          showToast(
            updated.status === 'paid'
              ? `Đã đóng "${updated.name}".`
              : `Đã chuyển "${updated.name}" về Chưa đóng.`,
            'success'
          );
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else if (action === 'edit-item' && id) {
        const existing = store.getState().bills.find((b) => b.id === id);
        if (existing) openBillForm(existing);
      } else if (action === 'delete-item' && id) {
        const existing = store.getState().bills.find((b) => b.id === id);
        const ok = await confirmDialog({
          title: 'Xóa hóa đơn định kỳ',
          message: `Bạn có chắc muốn xóa "${existing?.name || 'hóa đơn này'}"?`,
          confirmText: 'Xóa',
          danger: true,
        });
        if (ok) {
          try {
            await store.deleteBill(id);
            showToast('Đã xóa hóa đơn định kỳ.', 'success');
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      }
    };

    container.addEventListener('click', handleContainerClick);
    const unsubscribe = store.subscribe(renderData);
    return () => {
      unsubscribe();
      container.removeEventListener('click', handleContainerClick);
    };
  },
};
