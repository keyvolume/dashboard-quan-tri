/**
 * Phân hệ 4: Hóa đơn & Chi phí định kỳ
 * - Chỉ 1 ô Số tiền thực đóng (₫)
 * - Hỗ trợ thời hạn hợp đồng (startDate / endDate) và ngày nhắc đóng mỗi kỳ (dueDay)
 * - Bấm "Đã đóng" sẽ tự động sinh lịch nhắc kỳ tiếp theo cho tới khi hết hạn hợp đồng
 */
import { BILL_CATEGORIES, BILL_RECURRENCES, DUE_SOON_DAYS } from '../config.js';
import {
  attachMoneyInputs,
  diffDays,
  escapeHtml,
  formatDateVN,
  formatDueDeltaLabel,
  formatMoneyInput,
  formatMonthVN,
  formatVND,
  getBillDueState,
  getTodayIso,
  pad2,
  parseMoneyInput,
} from '../ui/formatters.js?v=7';
import { icon } from '../ui/icons.js';
import { closeModal, confirmDialog, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

function formatRecurrenceSummary({ recurrence, dueDay, startDate, endDate }) {
  if (recurrence === 'one_time') {
    return 'Khoản chi một lần — không tự động nhắc lại kỳ sau.';
  }
  const dayText = `ngày ${pad2(Number(dueDay) || 1)}`;
  const cycleText =
    recurrence === 'monthly'
      ? `${dayText} hàng tháng`
      : recurrence === 'quarterly'
        ? `${dayText} hàng quý (mỗi 3 tháng)`
        : `${dayText} hàng năm`;
  const rangeText = endDate
    ? `từ ${formatDateVN(startDate)} đến ${formatDateVN(endDate)}`
    : startDate
      ? `bắt đầu từ ${formatDateVN(startDate)} (không giới hạn kết thúc)`
      : '';
  return `Tự động nhắc ${cycleText}${rangeText ? `, ${rangeText}` : ''} khi bạn đánh dấu Đã đóng kỳ hiện tại.`;
}

function formatBillScheduleSubtitle(bill) {
  if (bill.recurrence === 'one_time') return 'Một lần';
  const day = pad2(Number(bill.dueDay) || Number((bill.dueDate || '01').slice(8, 10)) || 1);
  const cycle =
    bill.recurrence === 'monthly'
      ? `Ngày ${day} hàng tháng`
      : bill.recurrence === 'quarterly'
        ? `Ngày ${day} hàng quý`
        : `Ngày ${day} hàng năm`;
  if (bill.endDate) {
    return `${cycle} · HĐ: ${formatDateVN(bill.startDate)} – ${formatDateVN(bill.endDate)}`;
  }
  return cycle;
}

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
      status: ['all', 'attention', 'overdue', 'due_soon', 'upcoming', 'unpaid', 'paid'].includes(params.status)
        ? params.status
        : 'all',
      category: ['all', ...Object.keys(BILL_CATEGORIES)].includes(params.category) ? params.category : 'all',
      query: '',
    };

    function openBillForm(existing = null) {
      const isEdit = Boolean(existing);
      const today = getTodayIso();
      const data = existing || {
        name: '',
        category: state.category !== 'all' ? state.category : 'utilities',
        startDate: today,
        endDate: '',
        dueDate: today,
        dueDay: Number(today.slice(8, 10)),
        recurrence: 'monthly',
        amount: '',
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
                   placeholder="VD: Văn phòng cơ sở KDC Phú An" value="${escapeHtml(data.name)}" required />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="bill-category">Danh mục</label>
              <select id="bill-category" name="category" class="kv-select">${categoryOpts}</select>
            </div>
            <div>
              <label class="kv-label" for="bill-recurrence">Chu kỳ nhắc đóng</label>
              <select id="bill-recurrence" name="recurrence" class="kv-select">${recurrenceOpts}</select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="kv-label" for="bill-start" data-start-label>Ngày bắt đầu hợp đồng <span style="color:var(--kv-danger);">*</span></label>
              <input id="bill-start" name="startDate" type="date" class="kv-input tabular-nums" value="${escapeHtml(data.startDate || data.dueDate)}" required />
            </div>
            <div data-end-wrap>
              <label class="kv-label" for="bill-end">Ngày kết thúc hợp đồng</label>
              <input id="bill-end" name="endDate" type="date" class="kv-input tabular-nums" value="${escapeHtml(data.endDate || '')}" />
              <div class="text-[11px] mt-1" style="color: var(--kv-text-muted);">Để trống nếu không có hạn (điện, nước, BHXH...).</div>
            </div>
          </div>

          <div data-dueday-wrap>
            <label class="kv-label" for="bill-dueday">Ngày nhắc đóng mỗi kỳ (1–31)</label>
            <input id="bill-dueday" name="dueDay" type="number" min="1" max="31" class="kv-input tabular-nums"
                   style="max-width: 180px;"
                   value="${Number(data.dueDay) || Number((data.dueDate || '01').slice(8, 10)) || 1}" />
          </div>

          <div class="rounded-lg px-3.5 py-3 text-xs leading-relaxed border space-y-1.5"
               style="background: var(--kv-accent-soft); border-color: rgba(47, 93, 80, 0.16); color: var(--kv-accent);"
               data-auto-cycle-box>
            <div class="flex flex-wrap items-center justify-between gap-2" data-auto-cycle-line></div>
            <div class="opacity-90" data-recurrence-hint></div>
          </div>

          <div>
            <label class="kv-label" for="bill-amount" data-amount-label>Số tiền thực đóng (₫) <span style="color:var(--kv-danger);">*</span></label>
            <input id="bill-amount" name="amount" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums font-semibold"
                   placeholder="VD: 7.000.000"
                   value="${formatMoneyInput(data.amount)}" data-money-input />
            <div class="hidden text-[11px] mt-1" style="color: var(--kv-text-muted);" data-amount-hint>
              Với Điện / Nước, bạn có thể để trống — khi bấm <strong>Đã đóng</strong> hệ thống sẽ hỏi số tiền thực đóng của tháng đó.
            </div>
          </div>

          <div>
            <label class="kv-label" for="bill-provider">Đơn vị / Nhà cung cấp</label>
            <input id="bill-provider" name="provider" type="text" class="kv-input" maxlength="120"
                   placeholder="VD: BHXH Quận 8, Chủ nhà..." value="${escapeHtml(data.provider)}" />
          </div>
          <div>
            <label class="kv-label" for="bill-notes">Ghi chú</label>
            <textarea id="bill-notes" name="notes" rows="2" class="kv-textarea" maxlength="500"
                      placeholder="VD: Có cọc trước 1 tháng...">${escapeHtml(data.notes)}</textarea>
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
          const cycleLine = backdrop.querySelector('[data-auto-cycle-line]');
          const hintBox = backdrop.querySelector('[data-recurrence-hint]');
          const startLabel = backdrop.querySelector('[data-start-label]');
          const endWrap = backdrop.querySelector('[data-end-wrap]');
          const dueDayWrap = backdrop.querySelector('[data-dueday-wrap]');
          const catInput = form.querySelector('#bill-category');
          const amountLabel = backdrop.querySelector('[data-amount-label]');
          const amountInput = form.querySelector('#bill-amount');
          const amountHint = backdrop.querySelector('[data-amount-hint]');
          const startInput = form.querySelector('#bill-start');
          const endInput = form.querySelector('#bill-end');
          const dueDayInput = form.querySelector('#bill-dueday');
          const recInput = form.querySelector('#bill-recurrence');

          const isHistoricalPaid = isEdit && existing.status === 'paid';
          let dueDayTouched = isEdit;

          const updateAmountField = () => {
            const isUtilities = catInput.value === 'utilities';
            const isOptional = isUtilities && !isHistoricalPaid;
            if (amountLabel) {
              amountLabel.innerHTML = isOptional
                ? `Số tiền thực đóng (₫) <span style="color:var(--kv-text-muted);font-weight:400;">(tùy chọn)</span>`
                : `Số tiền thực đóng (₫) <span style="color:var(--kv-danger);">*</span>`;
            }
            if (amountInput) {
              amountInput.placeholder = isOptional
                ? 'Để trống — sẽ nhập khi có hóa đơn / lúc bấm Đã đóng'
                : 'VD: 7.000.000';
              amountInput.required = !isOptional;
            }
            if (amountHint) {
              amountHint.classList.toggle('hidden', !isOptional);
            }
          };

          const updateAutoCyclePreview = () => {
            const recurrence = recInput.value;
            const isOneTime = recurrence === 'one_time';
            const todayIso = getTodayIso();

            if (startLabel) {
              startLabel.innerHTML = isOneTime
                ? `Ngày đến hạn <span style="color:var(--kv-danger);">*</span>`
                : `Ngày bắt đầu hợp đồng <span style="color:var(--kv-danger);">*</span>`;
            }
            if (endWrap) endWrap.classList.toggle('hidden', isOneTime);
            if (dueDayWrap) dueDayWrap.classList.toggle('hidden', isOneTime);

            const startDate = startInput.value || todayIso;
            const endDate = isOneTime ? null : (endInput.value || null);
            const dueDay = Number(dueDayInput.value) || Number(startDate.slice(8, 10)) || 1;

            if (cycleLine) {
              if (isHistoricalPaid) {
                cycleLine.innerHTML = `
                  <span class="font-semibold tabular-nums">Kỳ đã đóng: ${escapeHtml(formatDateVN(existing.dueDate))}</span>
                  <span class="kv-badge kv-badge-success">Đã thanh toán</span>
                `;
              } else {
                const { dueDate, contractExpired } = store.computeCurrentCycleDueDate({
                  startDate,
                  endDate,
                  recurrence,
                  dueDay,
                  todayIso,
                });
                const delta = diffDays(dueDate, todayIso);
                let badgeHtml = '';
                if (contractExpired) {
                  badgeHtml = `<span class="kv-badge kv-badge-neutral">Hợp đồng đã kết thúc</span>`;
                } else if (delta < 0) {
                  badgeHtml = `<span class="kv-badge kv-badge-danger">Quá hạn · ${escapeHtml(formatDueDeltaLabel(dueDate, todayIso))}</span>`;
                } else if (delta <= DUE_SOON_DAYS) {
                  badgeHtml = `<span class="kv-badge kv-badge-warning">Sắp đến hạn · ${escapeHtml(formatDueDeltaLabel(dueDate, todayIso))}</span>`;
                } else {
                  badgeHtml = `<span class="kv-badge kv-badge-info">${escapeHtml(formatDueDeltaLabel(dueDate, todayIso))}</span>`;
                }
                cycleLine.innerHTML = `
                  <span class="tabular-nums">Hôm nay <strong>${escapeHtml(formatDateVN(todayIso))}</strong> → Kỳ hiện tại (tự tính): <strong>${escapeHtml(formatDateVN(dueDate))}</strong></span>
                  ${badgeHtml}
                `;
              }
            }

            if (hintBox) {
              hintBox.textContent = isHistoricalPaid
                ? 'Bản ghi lịch sử đã thanh toán — giữ nguyên hạn đóng cũ của kỳ này.'
                : formatRecurrenceSummary({
                    recurrence,
                    dueDay,
                    startDate,
                    endDate,
                  });
            }
          };

          startInput?.addEventListener('change', () => {
            if (!dueDayTouched && startInput.value) {
              dueDayInput.value = String(Number(startInput.value.slice(8, 10)) || 1);
            }
            updateAutoCyclePreview();
          });
          dueDayInput?.addEventListener('input', () => {
            dueDayTouched = true;
            updateAutoCyclePreview();
          });
          endInput?.addEventListener('change', updateAutoCyclePreview);
          recInput?.addEventListener('change', updateAutoCyclePreview);
          catInput?.addEventListener('change', updateAmountField);
          attachMoneyInputs(form);
          updateAutoCyclePreview();
          updateAmountField();

          form?.addEventListener('submit', async (event) => {
            event.preventDefault();
            const fd = new FormData(form);
            const category = String(fd.get('category') || 'other');
            const parsedAmount = parseMoneyInput(fd.get('amount'));
            const allowEmptyAmount = category === 'utilities' && !isHistoricalPaid;
            if (parsedAmount === null && !allowEmptyAmount) {
              if (errBox) {
                errBox.textContent = 'Vui lòng nhập số tiền thực đóng.';
                errBox.classList.remove('hidden');
              }
              return;
            }
            const todayIso = getTodayIso();
            const recurrence = String(fd.get('recurrence') || 'monthly');
            const isOneTime = recurrence === 'one_time';
            const startDate = String(fd.get('startDate') || '') || todayIso;
            const endDate = isOneTime ? null : (String(fd.get('endDate') || '').trim() || null);
            const dueDay = isOneTime
              ? Number(startDate.slice(8, 10)) || 1
              : Number(fd.get('dueDay') || startDate.slice(8, 10) || 1);

            const dueDate = isHistoricalPaid
              ? existing.dueDate
              : store.computeCurrentCycleDueDate({
                  startDate,
                  endDate,
                  recurrence,
                  dueDay,
                  todayIso,
                }).dueDate;

            const payload = {
              name: String(fd.get('name') || '').trim(),
              category,
              recurrence,
              startDate,
              endDate,
              dueDay,
              dueDate,
              billingMonth: dueDate.slice(0, 7),
              amount: parsedAmount,
              provider: String(fd.get('provider') || '').trim(),
              notes: String(fd.get('notes') || '').trim(),
            };

            try {
              if (isEdit) {
                await store.updateBill(existing.id, payload);
                showToast(`Đã cập nhật hóa đơn — Hạn kỳ hiện tại: ${formatDateVN(dueDate)}.`, 'success');
              } else {
                await store.addBill(payload);
                showToast(`Đã thêm hóa đơn — Hệ thống tự nhắc kỳ ${formatDateVN(dueDate)}.`, 'success');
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
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Tổng chi phí (tập lọc)</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-text);">${escapeHtml(formatVND(summary.totalAmount))}</div>
          <div class="text-xs mt-1 tabular-nums" style="color: var(--kv-text-muted);">${items.length} kỳ hóa đơn</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Đã đóng</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: var(--kv-success);">${escapeHtml(formatVND(summary.paidTotal))}</div>
          <div class="text-xs mt-1" style="color: var(--kv-text-muted);">Đã thanh toán</div>
        </div>
        <div class="kv-card p-4">
          <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Chưa đóng</div>
          <div class="text-2xl font-bold tabular-nums mt-1" style="color: ${summary.overdueCount > 0 ? 'var(--kv-danger)' : 'var(--kv-warning)'};">${escapeHtml(formatVND(summary.unpaidTotal))}</div>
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
          const scheduleSubtitle = formatBillScheduleSubtitle(bill);

          let statusControlHtml = '';
          if (isPaid) {
            statusControlHtml = `
              <button type="button"
                      class="kv-badge kv-status-toggle kv-badge-success"
                      data-action="toggle-status"
                      data-id="${escapeHtml(bill.id)}"
                      title="Bấm để hoàn tác về Chưa đóng">
                ${icon('check', 'w-3 h-3')} Đã đóng
              </button>
            `;
          } else if (dueState === 'overdue') {
            statusControlHtml = `
              <button type="button"
                      class="kv-badge kv-status-toggle kv-badge-danger"
                      data-action="toggle-status"
                      data-id="${escapeHtml(bill.id)}"
                      title="Đã quá hạn — bấm để đánh dấu Đã đóng">
                Quá hạn
              </button>
            `;
          } else if (dueState === 'due_soon') {
            statusControlHtml = `
              <button type="button"
                      class="kv-badge kv-status-toggle kv-badge-warning"
                      data-action="toggle-status"
                      data-id="${escapeHtml(bill.id)}"
                      title="Sắp đến hạn — bấm để đánh dấu Đã đóng">
                Sắp đến hạn
              </button>
            `;
          } else {
            statusControlHtml = `
              <button type="button"
                      class="kv-badge kv-badge-neutral"
                      disabled
                      aria-disabled="true"
                      style="cursor:not-allowed;opacity:0.78;"
                      title="Chưa tới hạn đóng (${escapeHtml(deltaLabel)}). Chỉ đóng được khi Sắp đến hạn (≤ ${DUE_SOON_DAYS} ngày) hoặc Quá hạn.">
                Chưa tới hạn
              </button>
            `;
          }

          return `
            <tr>
              <td>
                <div class="font-semibold mb-0.5" style="color: var(--kv-text);">${escapeHtml(bill.name)}</div>
                <div class="text-xs tabular-nums" style="color: var(--kv-text-muted);">
                  ${escapeHtml(scheduleSubtitle)}${bill.provider ? ` · ${escapeHtml(bill.provider)}` : ''}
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
              <td class="text-right tabular-nums font-semibold" style="color: ${bill.amount === null ? 'var(--kv-text-muted)' : 'var(--kv-text)'};">
                ${bill.amount === null ? '<span style="font-weight:400;">Chưa có số</span>' : escapeHtml(formatVND(bill.amount))}
              </td>
              <td class="text-center">${statusControlHtml}</td>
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
            <table class="kv-table" style="min-width: 760px;">
              <thead>
                <tr>
                  <th>Khoản chi / Chu kỳ hợp đồng</th>
                  <th>Danh mục</th>
                  <th>Hạn đóng kỳ này</th>
                  <th class="text-right">Số tiền</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="px-4 py-2.5 text-xs border-t" style="border-color: var(--kv-border); background: var(--kv-surface-subtle); color: var(--kv-text-muted);">
            Chỉ có thể đánh dấu <strong>Đã đóng</strong> khi hóa đơn ở trạng thái <strong>Sắp đến hạn</strong> (≤ ${DUE_SOON_DAYS} ngày) hoặc <strong>Quá hạn</strong>. Khoản <strong>Chưa tới hạn</strong> được khóa tự động.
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
            <button type="button" class="kv-chip" data-filter-status="attention">Cần chú ý</button>
            <button type="button" class="kv-chip" data-filter-status="overdue">Quá hạn</button>
            <button type="button" class="kv-chip" data-filter-status="due_soon">Sắp đến hạn</button>
            <button type="button" class="kv-chip" data-filter-status="upcoming">Chưa tới hạn</button>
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
        const existing = store.getState().bills.find((b) => b.id === id);
        if (!existing) return;

        const finishToggle = async (options = {}) => {
          try {
            const result = await store.toggleBillStatus(id, options);
            if (result.status === 'paid') {
              if (result._nextBillCreated) {
                showToast(
                  `Đã đóng ${formatMonthVN(result.billingMonth)} (${formatVND(result.amount)}) — Đã tạo lịch nhắc kỳ tiếp theo: ${formatDateVN(result._nextBillCreated.dueDate)}.`,
                  'success',
                  4800
                );
              } else if (result._contractCompleted) {
                showToast(
                  `Đã đóng kỳ cuối cùng — Hợp đồng đã hoàn tất đến ${formatDateVN(result.endDate)}.`,
                  'success',
                  4500
                );
              } else {
                showToast(`Đã đánh dấu Đã đóng "${result.name}".`, 'success');
              }
            } else {
              showToast(`Đã chuyển "${result.name}" về Chưa đóng.`, 'success');
            }
          } catch (err) {
            showToast(err.message, 'error');
          }
        };

        if (
          existing.status === 'unpaid' &&
          (existing.amount === null || existing.category === 'utilities')
        ) {
          openModal({
            title: `Xác nhận đã đóng — ${existing.name}`,
            size: 'sm',
            bodyHtml: `
              <form id="bill-paid-form" class="space-y-3" novalidate>
                <p class="text-xs m-0" style="color: var(--kv-text-muted);">
                  Nhập số tiền thực đóng của <strong>${escapeHtml(formatMonthVN(existing.billingMonth))}</strong> (hạn ${escapeHtml(formatDateVN(existing.dueDate))}):
                </p>
                <div class="hidden rounded-lg px-3 py-2 text-xs font-medium"
                     style="background:var(--kv-danger-bg);color:var(--kv-danger);border:1px solid var(--kv-danger-border);"
                     data-paid-error></div>
                <div>
                  <label class="kv-label" for="paid-amount-input">Số tiền thực đóng (₫) <span style="color:var(--kv-danger);">*</span></label>
                  <input id="paid-amount-input" name="paidAmount" type="text" inputmode="numeric" autocomplete="off"
                         class="kv-input tabular-nums font-semibold"
                         placeholder="VD: 380.000"
                         value="${formatMoneyInput(existing.amount)}" data-money-input required />
                </div>
                ${existing.category === 'utilities' && existing.recurrence !== 'one_time'
                  ? `<div class="text-[11px]" style="color: var(--kv-text-muted);">Kỳ tiếp theo sẽ tự động tạo ở trạng thái <strong>Chưa có số</strong> để bạn nhập khi có hóa đơn tháng sau.</div>`
                  : ''}
              </form>
            `,
            footerHtml: `
              <button type="button" class="kv-btn kv-btn-secondary" data-modal-close>Hủy</button>
              <button type="submit" form="bill-paid-form" class="kv-btn kv-btn-primary">Xác nhận đã đóng</button>
            `,
            onMount(backdrop) {
              const pForm = backdrop.querySelector('#bill-paid-form');
              const pErr = backdrop.querySelector('[data-paid-error]');
              attachMoneyInputs(pForm);
              pForm?.addEventListener('submit', async (ev) => {
                ev.preventDefault();
                const num = parseMoneyInput(new FormData(pForm).get('paidAmount'));
                if (num === null || !Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
                  if (pErr) {
                    pErr.textContent = 'Vui lòng nhập số tiền thực đóng hợp lệ (số nguyên không âm).';
                    pErr.classList.remove('hidden');
                  }
                  return;
                }
                closeModal();
                await finishToggle({ paidAmount: num });
              });
            },
          });
        } else {
          await finishToggle();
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
