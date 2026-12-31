/**
 * Phân hệ 1: Tổng quan (Dashboard) & Điều hướng nhanh
 */
import { DUE_SOON_DAYS, SCHEDULE_CATEGORIES, BILL_CATEGORIES } from '../config.js';
import {
  escapeHtml,
  formatDateVN,
  formatDueDeltaLabel,
  formatMonthVN,
  formatVND,
  getBillDueState,
  getCurrentMonth,
  getTodayIso,
} from '../ui/formatters.js';
import { icon } from '../ui/icons.js';

export const dashboardModule = {
  id: 'dashboard',
  label: 'Tổng quan',
  shortLabel: 'Tổng quan',
  description: 'Tóm tắt nhanh lịch dạy, công việc, quỹ lương và hóa đơn định kỳ.',
  route: 'dashboard',
  icon: 'dashboard',
  order: 10,

  mount(container, { store, router }) {
    function render() {
      const todayIso = getTodayIso();
      const currentMonth = getCurrentMonth();
      const summary = store.getDashboardSummary({
        month: currentMonth,
        todayIso,
        dueSoonDays: DUE_SOON_DAYS,
      });

      const scheduleRows = summary.schedule.upcomingItems.length
        ? summary.schedule.upcomingItems
            .map((item) => {
              const cat = SCHEDULE_CATEGORIES[item.category] || SCHEDULE_CATEGORIES.task;
              const isToday = item.date === todayIso;
              const timeStr = item.startTime
                ? `${item.startTime}${item.endTime ? `–${item.endTime}` : ''}`
                : 'Cả ngày';
              return `
                <div class="flex items-start justify-between gap-3 py-3 border-b last:border-b-0" style="border-color: var(--kv-border);">
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5 mb-1">
                      <span class="kv-badge ${cat.badgeClass}">${escapeHtml(cat.label)}</span>
                      ${isToday ? `<span class="kv-badge kv-badge-accent">Hôm nay</span>` : ''}
                    </div>
                    <div class="text-sm font-medium truncate" style="color: var(--kv-text);">${escapeHtml(item.title)}</div>
                    <div class="text-xs mt-0.5 tabular-nums" style="color: var(--kv-text-muted);">
                      ${escapeHtml(formatDateVN(item.date))} · ${escapeHtml(timeStr)}${item.assignee ? ` · ${escapeHtml(item.assignee)}` : ''}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div class="py-8 text-center text-sm" style="color: var(--kv-text-muted);">Không có lịch hoặc công việc đang chờ.</div>`;

      const billRows = summary.bills.attentionItems.length
        ? summary.bills.attentionItems
            .map((bill) => {
              const cat = BILL_CATEGORIES[bill.category] || BILL_CATEGORIES.other;
              const dueState = getBillDueState(bill, todayIso, DUE_SOON_DAYS);
              const badgeHtml =
                dueState === 'overdue'
                  ? `<span class="kv-badge kv-badge-danger">Quá hạn</span>`
                  : `<span class="kv-badge kv-badge-warning">Sắp đến hạn</span>`;
              return `
                <div class="flex items-start justify-between gap-3 py-3 border-b last:border-b-0" style="border-color: var(--kv-border);">
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-1.5 mb-1">
                      ${badgeHtml}
                      <span class="kv-badge ${cat.badgeClass}">${escapeHtml(cat.label)}</span>
                    </div>
                    <div class="text-sm font-medium truncate" style="color: var(--kv-text);">${escapeHtml(bill.name)}</div>
                    <div class="text-xs mt-0.5 tabular-nums" style="color: var(--kv-text-muted);">
                      Hạn: ${escapeHtml(formatDateVN(bill.dueDate))} · ${escapeHtml(formatDueDeltaLabel(bill.dueDate, todayIso))}
                    </div>
                  </div>
                  <div class="text-sm font-semibold tabular-nums shrink-0" style="color: ${bill.amount === null ? 'var(--kv-text-muted)' : 'var(--kv-text)'};">
                    ${bill.amount === null ? 'Chưa có số' : escapeHtml(formatVND(bill.amount))}
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div class="py-8 text-center text-sm" style="color: var(--kv-text-muted);">Không có hóa đơn quá hạn hoặc sắp đến hạn trong ${DUE_SOON_DAYS} ngày tới.</div>`;

      container.innerHTML = `
        <div class="kv-page-enter space-y-6">
          <div class="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 class="text-2xl font-bold tracking-tight m-0" style="color: var(--kv-text);">Tổng quan</h1>
              <p class="text-sm mt-1 mb-0" style="color: var(--kv-text-muted);">
                ${escapeHtml(formatMonthVN(currentMonth))} · Hôm nay ${escapeHtml(formatDateVN(todayIso))} — Bấm vào từng thẻ KPI để xem chi tiết.
              </p>
            </div>
          </div>

          <!-- 3 KPI Cards -->
          <section class="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Chỉ số tổng quan">
            <button type="button" class="kv-card kv-card-interactive p-5 text-left w-full" data-goto-kpi="schedule">
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Lịch & Công việc sắp tới</span>
                <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style="background: var(--kv-accent-soft); color: var(--kv-accent);">
                  ${icon('calendar', 'w-4 h-4')}
                </span>
              </div>
              <div class="text-3xl font-bold tabular-nums" style="color: var(--kv-text);">${summary.schedule.pendingCount}</div>
              <div class="mt-2 flex items-center justify-between gap-2 text-xs" style="color: var(--kv-text-muted);">
                <span class="tabular-nums">Hôm nay: <strong style="color:var(--kv-text);">${summary.schedule.dueTodayCount}</strong> · 7 ngày tới: <strong style="color:var(--kv-text);">${summary.schedule.dueNext7DaysCount}</strong></span>
                <span class="inline-flex items-center gap-1 font-medium" style="color: var(--kv-accent);">Chi tiết ${icon('arrowRight', 'w-3.5 h-3.5')}</span>
              </div>
            </button>

            <button type="button" class="kv-card kv-card-interactive p-5 text-left w-full" data-goto-kpi="payroll">
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Quỹ lương ${escapeHtml(formatMonthVN(currentMonth))}</span>
                <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style="background: var(--kv-success-bg); color: var(--kv-success);">
                  ${icon('payroll', 'w-4 h-4')}
                </span>
              </div>
              <div class="text-2xl lg:text-[28px] font-bold tabular-nums truncate" style="color: var(--kv-text);">${escapeHtml(formatVND(summary.payroll.totalFund))}</div>
              <div class="mt-2 flex items-center justify-between gap-2 text-xs" style="color: var(--kv-text-muted);">
                <span class="tabular-nums">Đã trả: <strong style="color:var(--kv-success);">${summary.payroll.paidCount}/${summary.payroll.totalCount}</strong> nhân viên</span>
                <span class="inline-flex items-center gap-1 font-medium" style="color: var(--kv-accent);">Chi tiết ${icon('arrowRight', 'w-3.5 h-3.5')}</span>
              </div>
            </button>

            <button type="button" class="kv-card kv-card-interactive p-5 text-left w-full" data-goto-kpi="bills">
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-xs font-semibold uppercase tracking-wider" style="color: var(--kv-text-muted);">Hóa đơn cần chú ý</span>
                <span class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style="background: ${summary.bills.overdueCount > 0 ? 'var(--kv-danger-bg)' : 'var(--kv-warning-bg)'}; color: ${summary.bills.overdueCount > 0 ? 'var(--kv-danger)' : 'var(--kv-warning)'};">
                  ${icon('receipt', 'w-4 h-4')}
                </span>
              </div>
              <div class="flex items-baseline gap-2">
                <span class="text-3xl font-bold tabular-nums" style="color: var(--kv-text);">${summary.bills.attentionCount}</span>
                <span class="text-sm font-medium tabular-nums" style="color: var(--kv-text-muted);">· ${escapeHtml(formatVND(summary.bills.attentionAmount))}</span>
              </div>
              <div class="mt-2 flex items-center justify-between gap-2 text-xs" style="color: var(--kv-text-muted);">
                <span class="tabular-nums">Quá hạn: <strong style="color:var(--kv-danger);">${summary.bills.overdueCount}</strong> · Sắp đến hạn: <strong style="color:var(--kv-warning);">${summary.bills.dueSoonCount}</strong></span>
                <span class="inline-flex items-center gap-1 font-medium" style="color: var(--kv-accent);">Chi tiết ${icon('arrowRight', 'w-3.5 h-3.5')}</span>
              </div>
            </button>
          </section>

          <!-- Summary Lists -->
          <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div class="kv-card p-5">
              <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--kv-border);">
                <h2 class="text-base font-semibold m-0" style="color: var(--kv-text);">Lịch & Công việc sắp tới</h2>
                <button type="button" class="kv-btn kv-btn-ghost" style="padding:5px 10px;font-size:0.8rem;" data-goto-kpi="schedule">
                  Xem tất cả ${icon('arrowRight', 'w-3.5 h-3.5')}
                </button>
              </div>
              <div>${scheduleRows}</div>
            </div>

            <div class="kv-card p-5">
              <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--kv-border);">
                <h2 class="text-base font-semibold m-0" style="color: var(--kv-text);">Hóa đơn quá hạn & sắp đến hạn</h2>
                <button type="button" class="kv-btn kv-btn-ghost" style="padding:5px 10px;font-size:0.8rem;" data-goto-kpi="bills">
                  Xem tất cả ${icon('arrowRight', 'w-3.5 h-3.5')}
                </button>
              </div>
              <div>${billRows}</div>
            </div>
          </section>
        </div>
      `;

      container.querySelectorAll('[data-goto-kpi]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-goto-kpi');
          if (target === 'schedule') {
            router.navigate('schedule', { status: 'pending' });
          } else if (target === 'payroll') {
            router.navigate('payroll', { month: currentMonth });
          } else if (target === 'bills') {
            router.navigate('bills', { status: 'attention' });
          }
        });
      });
    }

    render();
    const unsubscribe = store.subscribe(render);
    return () => unsubscribe();
  },
};
