/**
 * Phân hệ 3: Bảng lương nhân viên (tự động tính Thực lãnh & Tổng quỹ lương + toggle 1 chạm)
 */
import {
  escapeHtml,
  formatMonthVN,
  formatVND,
  getCurrentMonth,
} from '../ui/formatters.js';
import { icon } from '../ui/icons.js';
import { closeModal, confirmDialog, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

export const payrollModule = {
  id: 'payroll',
  label: 'Bảng lương nhân viên',
  shortLabel: 'Bảng lương',
  description: 'Quản lý lương cứng, phụ cấp, thưởng, khấu trừ và theo dõi trạng thái chi trả theo tháng.',
  route: 'payroll',
  icon: 'payroll',
  order: 30,

  mount(container, { store, params = {} }) {
    const monthParam = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month || '')
      ? params.month
      : getCurrentMonth();

    const state = {
      month: monthParam,
      status: 'all',
      query: '',
    };

    function openPayrollForm(existing = null) {
      const isEdit = Boolean(existing);
      const data = existing || {
        month: state.month,
        employeeCode: '',
        employeeName: '',
        role: '',
        baseSalary: 0,
        allowance: 0,
        bonus: 0,
        deduction: 0,
        status: 'unpaid',
        notes: '',
      };

      const bodyHtml = `
        <form id="payroll-form" class="space-y-4" novalidate>
          <div class="hidden rounded-lg px-3 py-2 text-xs font-medium"
               style="background:var(--kv-danger-bg);color:var(--kv-danger);border:1px solid var(--kv-danger-border);"
               data-form-error></div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="pay-month">Kỳ lương <span style="color:var(--kv-danger);">*</span></label>
              <input id="pay-month" name="month" type="month" class="kv-input tabular-nums" value="${escapeHtml(data.month)}" required />
            </div>
            <div>
              <label class="kv-label" for="pay-code">Mã nhân viên</label>
              <input id="pay-code" name="employeeCode" type="text" class="kv-input" maxlength="30"
                     placeholder="VD: KV-006" value="${escapeHtml(data.employeeCode)}" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="pay-name">Họ tên nhân viên <span style="color:var(--kv-danger);">*</span></label>
              <input id="pay-name" name="employeeName" type="text" class="kv-input" maxlength="120"
                     placeholder="VD: Nguyễn Văn A" value="${escapeHtml(data.employeeName)}" required />
            </div>
            <div>
              <label class="kv-label" for="pay-role">Vị trí / Chức vụ</label>
              <input id="pay-role" name="role" type="text" class="kv-input" maxlength="100"
                     placeholder="VD: Giảng viên / Điều phối" value="${escapeHtml(data.role)}" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="pay-base">Lương cứng (₫)</label>
              <input id="pay-base" name="baseSalary" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     value="${Number(data.baseSalary) || 0}" data-calc-field />
            </div>
            <div>
              <label class="kv-label" for="pay-allowance">Phụ cấp (₫)</label>
              <input id="pay-allowance" name="allowance" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     value="${Number(data.allowance) || 0}" data-calc-field />
            </div>
            <div>
              <label class="kv-label" for="pay-bonus">Thưởng (₫)</label>
              <input id="pay-bonus" name="bonus" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     value="${Number(data.bonus) || 0}" data-calc-field />
            </div>
            <div>
              <label class="kv-label" for="pay-deduction">Khấu trừ (₫)</label>
              <input id="pay-deduction" name="deduction" type="number" min="0" step="1000" class="kv-input tabular-nums"
                     value="${Number(data.deduction) || 0}" data-calc-field />
            </div>
          </div>

          <div class="rounded-lg px-4 py-3 flex items-center justify-between gap-2 border"
               style="background: var(--kv-surface-subtle); border-color: var(--kv-border);">
            <span class="text-sm font-medium" style="color: var(--kv-text-muted);">Thực lãnh (tự động tính)</span>
            <span class="text-lg font-bold tabular-nums" data-net-preview style="color: var(--kv-accent);">0 ₫</span>
          </div>
          <div class="hidden text-xs font-medium" style="color: var(--kv-danger);" data-net-warning>
            Cảnh báo: Khấu trừ đang lớn hơn tổng thu nhập (thực lãnh âm).
          </div>

          <div>
            <label class="kv-label" for="pay-notes">Ghi chú</label>
            <textarea id="pay-notes" name="notes" rows="2" class="kv-textarea" maxlength="500"
                      placeholder="Ghi chú thưởng KPI, tạm ứng...">${escapeHtml(data.notes)}</textarea>
          </div>
        </form>
      `;

      const footerHtml = `
        <button type="button" class="kv-btn kv-btn-secondary" data-modal-close>Hủy</button>
        <button type="submit" form="payroll-form" class="kv-btn kv-btn-primary">${isEdit ? 'Lưu thay đổi' : 'Thêm nhân viên'}</button>
      `;

      openModal({
        title: isEdit ? 'Chỉnh sửa bảng lương' : 'Thêm nhân viên vào bảng lương',
        bodyHtml,
        footerHtml,
        onMount(backdrop) {
          const form = backdrop.querySelector('#payroll-form');
          const errBox = backdrop.querySelector('[data-form-error]');
          const netPreview = backdrop.querySelector('[data-net-preview]');
          const netWarning = backdrop.querySelector('[data-net-warning]');

          const recalc = () => {
            const base = Number(form.baseSalary.value) || 0;
            const allow = Number(form.allowance.value) || 0;
            const bonus = Number(form.bonus.value) || 0;
            const ded = Number(form.deduction.value) || 0;
            const net = base + allow + bonus - ded;
            if (netPreview) {
              netPreview.textContent = formatVND(net);
              netPreview.style.color = net < 0 ? 'var(--kv-danger)' : 'var(--kv-accent)';
            }
            if (netWarning) {
              netWarning.classList.toggle('hidden', net >= 0);
            }
          };

          form?.querySelectorAll('[data-calc-field]').forEach((input) => {
            input.addEventListener('input', recalc);
          });
          recalc();

          form?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const fd = new FormData(form);
            const payload = {
              month: String(fd.get('month') || ''),
              employeeCode: String(fd.get('employeeCode') || '').trim(),
              employeeName: String(fd.get('employeeName') || '').trim(),
              role: String(fd.get('role') || '').trim(),
              baseSalary: fd.get('baseSalary') === '' ? 0 : Number(fd.get('baseSalary')),
              allowance: fd.get('allowance') === '' ? 0 : Number(fd.get('allowance')),
              bonus: fd.get('bonus') === '' ? 0 : Number(fd.get('bonus')),
              deduction: fd.get('deduction') === '' ? 0 : Number(fd.get('deduction')),
              notes: String(fd.get('notes') || '').trim(),
            };

            try {
              if (isEdit) {
                await store.updatePayroll(existing.id, payload);
                showToast('Đã cập nhật bảng lương nhân viên.', 'success');
              } else {
                await store.addPayroll(payload);
                state.month = payload.month;
                const monthInput = container.querySelector('[data-filter-month]');
                if (monthInput) monthInput.value = state.month;
                showToast('Đã thêm nhân viên vào bảng lương.', 'success');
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

      const summary = store.getPayrollSummary(state.month);
      const items = store.listPayroll(state);

      summaryEl.innerHTML = `
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Tổng quỹ lương (${escapeHtml(formatMonthVN(state.month))})</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-text);">${escapeHtml(formatVND(summary.totalFund))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">${summary.totalCount} nhân viên</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Đã thanh toán</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-success);">${escapeHtml(formatVND(summary.paidTotal))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">${summary.paidCount} nhân viên</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Còn phải trả</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-warning);">${escapeHtml(formatVND(summary.unpaidTotal))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">${summary.unpaidCount} nhân viên</div>
        </div>
      `;

      if (items.length === 0) {
        listEl.innerHTML = `
          <div class="kv-card p-10 text-center">
            <div class="text-sm font-medium mb-1" style="color: var(--kv-text);">Chưa có dữ liệu bảng lương cho ${escapeHtml(formatMonthVN(state.month))}</div>
            <p class="text-xs mb-4 mt-0" style="color: var(--kv-text-muted);">Bấm "Thêm nhân viên" để bắt đầu lập bảng lương tháng này.</p>
            <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">${icon('plus', 'w-4 h-4')} Thêm nhân viên</button>
          </div>
        `;
        return;
      }

      const rows = items
        .map((rec) => {
          const isPaid = rec.status === 'paid';
          const netColor = rec.netSalary < 0 ? 'var(--kv-danger)' : 'var(--kv-text)';
          return `
            <tr>
              <td>
                <div class="font-semibold" style="color: var(--kv-text);">${escapeHtml(rec.employeeName)}</div>
                <div class="text-xs mt-0.5" style="color: var(--kv-text-muted);">
                  ${rec.employeeCode ? `${escapeHtml(rec.employeeCode)} · ` : ''}${escapeHtml(rec.role || 'Chưa ghi vị trí')}
                </div>
              </td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(rec.baseSalary))}</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(rec.allowance))}</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(rec.bonus))}</td>
              <td class="text-right tabular-nums" style="color: ${rec.deduction > 0 ? 'var(--kv-danger)' : 'var(--kv-text-muted)'};">${rec.deduction > 0 ? `-${escapeHtml(formatVND(rec.deduction))}` : '0 ₫'}</td>
              <td class="text-right tabular-nums font-bold" style="color: ${netColor};">${escapeHtml(formatVND(rec.netSalary))}</td>
              <td class="text-center">
                <button type="button"
                        class="kv-badge kv-status-toggle ${isPaid ? 'kv-badge-success' : 'kv-badge-warning'}"
                        data-action="toggle-status"
                        data-id="${escapeHtml(rec.id)}"
                        title="Bấm để đổi trạng thái thanh toán">
                  ${isPaid ? `${icon('check', 'w-3 h-3')} Đã thanh toán` : 'Chưa thanh toán'}
                </button>
              </td>
              <td class="text-right">
                <div class="inline-flex items-center gap-0.5">
                  <button type="button" class="kv-btn-icon" data-action="edit-item" data-id="${escapeHtml(rec.id)}" title="Sửa" aria-label="Sửa bảng lương">
                    ${icon('edit', 'w-4 h-4')}
                  </button>
                  <button type="button" class="kv-btn-icon is-danger" data-action="delete-item" data-id="${escapeHtml(rec.id)}" title="Xóa" aria-label="Xóa bảng lương">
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
                  <th>Nhân viên</th>
                  <th class="text-right">Lương cứng</th>
                  <th class="text-right">Phụ cấp</th>
                  <th class="text-right">Thưởng</th>
                  <th class="text-right">Khấu trừ</th>
                  <th class="text-right">Thực lãnh</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="px-4 py-2.5 text-xs border-t" style="border-color: var(--kv-border); background: var(--kv-surface-subtle); color: var(--kv-text-muted);">
            Mẹo: Bấm trực tiếp vào nhãn <strong>Chưa thanh toán / Đã thanh toán</strong> để cập nhật trạng thái chi trả ngay lập tức.
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="kv-page-enter space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight m-0" style="color: var(--kv-text);">Bảng lương nhân viên</h1>
            <p class="text-sm mt-1 mb-0" style="color: var(--kv-text-muted);">Tự động tính Thực lãnh và Tổng quỹ lương theo tháng.</p>
          </div>
          <button type="button" class="kv-btn kv-btn-primary" data-action="add-item">
            ${icon('plus', 'w-4 h-4')}
            <span>Thêm nhân viên</span>
          </button>
        </div>

        <section class="grid grid-cols-1 sm:grid-cols-3 gap-4" data-summary-region aria-label="Tổng hợp quỹ lương"></section>

        <div class="kv-card p-4">
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label class="kv-label" for="payroll-month-filter">Kỳ lương</label>
              <input id="payroll-month-filter" type="month" class="kv-input tabular-nums" value="${escapeHtml(state.month)}" data-filter-month />
            </div>
            <div>
              <label class="kv-label" for="payroll-status-filter">Trạng thái</label>
              <select id="payroll-status-filter" class="kv-select" data-filter-status>
                <option value="all">Tất cả trạng thái</option>
                <option value="unpaid">Chưa thanh toán</option>
                <option value="paid">Đã thanh toán</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="kv-label" for="payroll-search">Tìm nhân viên</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--kv-text-muted);">
                  ${icon('search', 'w-4 h-4')}
                </span>
                <input id="payroll-search" type="search" class="kv-input" style="padding-left:36px;"
                       placeholder="Tên, mã nhân viên, chức vụ..." data-filter-query />
              </div>
            </div>
          </div>
        </div>

        <div data-list-region></div>
      </div>
    `;

    renderData();

    container.querySelector('[data-filter-month]')?.addEventListener('change', (event) => {
      if (event.target.value) {
        state.month = event.target.value;
        renderData();
      }
    });
    container.querySelector('[data-filter-status]')?.addEventListener('change', (event) => {
      state.status = event.target.value;
      renderData();
    });
    container.querySelector('[data-filter-query]')?.addEventListener('input', (event) => {
      state.query = event.target.value;
      renderData();
    });

    const handleContainerClick = async (event) => {
      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'add-item') {
        openPayrollForm(null);
      } else if (action === 'toggle-status' && id) {
        try {
          const updated = await store.togglePayrollStatus(id);
          showToast(
            updated.status === 'paid'
              ? `Đã đánh dấu thanh toán lương cho ${updated.employeeName}.`
              : `Đã chuyển ${updated.employeeName} về Chưa thanh toán.`,
            'success'
          );
        } catch (err) {
          showToast(err.message, 'error');
        }
      } else if (action === 'edit-item' && id) {
        const existing = store.getState().payroll.find((r) => r.id === id);
        if (existing) openPayrollForm(existing);
      } else if (action === 'delete-item' && id) {
        const existing = store.getState().payroll.find((r) => r.id === id);
        const ok = await confirmDialog({
          title: 'Xóa bản ghi lương',
          message: `Xóa lương của "${existing?.employeeName || 'nhân viên này'}" khỏi ${formatMonthVN(state.month)}?`,
          confirmText: 'Xóa',
          danger: true,
        });
        if (ok) {
          try {
            await store.deletePayroll(id);
            showToast('Đã xóa bản ghi lương.', 'success');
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
