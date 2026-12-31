/**
 * Phân hệ 3: Bảng lương nhân viên (theo mẫu PHIẾU LƯƠNG NHÂN VIÊN VĂN PHÒNG — CÔNG TY TNHH Keyvolume Group)
 * - Chi tiết thu nhập: Lương cơ bản, Phụ cấp ăn trưa, Phụ cấp xăng xe, Tăng ca, Thưởng chuyên cần, Doanh thu công ty (+ %)
 * - Chi tiết khấu trừ: BHXH, BHYT, BHTN, BHTNLĐ (có tùy chọn Công ty hỗ trợ), Thuế TNCN, Khấu trừ khác
 * - Hỗ trợ Xem & In Phiếu lương chuẩn A4 (window.print)
 */
import {
  attachMoneyInputs,
  escapeHtml,
  formatDateVN,
  formatMoneyInput,
  formatMonthVN,
  formatVND,
  getCurrentMonth,
  parseMoneyInput,
} from '../ui/formatters.js?v=7';
import { icon } from '../ui/icons.js';
import { closeModal, confirmDialog, openModal } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

function num(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  return parseMoneyInput(v) ?? 0;
}

function calcPreview(form) {
  const baseSalary = num(form.baseSalary.value);
  const mealAllowance = num(form.mealAllowance.value);
  const fuelAllowance = num(form.fuelAllowance.value);
  const overtimePay = num(form.overtimePay.value);
  const attendanceBonus = num(form.attendanceBonus.value);
  const revenueBonus = num(form.revenueBonus.value);

  const bhxh = num(form.bhxh.value);
  const bhyt = num(form.bhyt.value);
  const bhtn = num(form.bhtn.value);
  const bhtnld = num(form.bhtnld.value);
  const companyCovers = Boolean(form.companyCoversInsurance.checked);
  const pitTax = num(form.pitTax.value);
  const otherDeduction = num(form.otherDeduction.value);

  const grossIncome = baseSalary + mealAllowance + fuelAllowance + overtimePay + attendanceBonus + revenueBonus;
  const insuranceTotal = bhxh + bhyt + bhtn + bhtnld;
  const totalDeduction = (companyCovers ? 0 : insuranceTotal) + pitTax + otherDeduction;
  const netSalary = grossIncome - totalDeduction;

  return { grossIncome, insuranceTotal, totalDeduction, netSalary, companyCovers };
}

function getNormalizedFields(rec) {
  const baseSalary = num(rec.baseSalary);
  const mealAllowance = rec.mealAllowance !== undefined ? num(rec.mealAllowance) : num(rec.allowance);
  const fuelAllowance = num(rec.fuelAllowance);
  const overtimePay = num(rec.overtimePay);
  const attendanceBonus = rec.attendanceBonus !== undefined ? num(rec.attendanceBonus) : num(rec.bonus);
  const revenueBonus = num(rec.revenueBonus);
  const revenueBonusLabel = rec.revenueBonusLabel || 'Doanh thu công ty + %';

  const bhxh = num(rec.bhxh);
  const bhyt = num(rec.bhyt);
  const bhtn = num(rec.bhtn);
  const bhtnld = num(rec.bhtnld);
  const companyCoversInsurance = rec.companyCoversInsurance !== false;
  const pitTax = num(rec.pitTax);
  const otherDeduction = rec.otherDeduction !== undefined ? num(rec.otherDeduction) : num(rec.deduction);

  const allowance = mealAllowance + fuelAllowance;
  const bonus = overtimePay + attendanceBonus + revenueBonus;
  const grossIncome = baseSalary + allowance + bonus;
  const insuranceTotal = bhxh + bhyt + bhtn + bhtnld;
  const deduction = (companyCoversInsurance ? 0 : insuranceTotal) + pitTax + otherDeduction;
  const netSalary = grossIncome - deduction;

  return {
    baseSalary,
    mealAllowance,
    fuelAllowance,
    overtimePay,
    attendanceBonus,
    revenueBonus,
    revenueBonusLabel,
    baseSalaryNote: rec.baseSalaryNote || '',
    mealAllowanceNote: rec.mealAllowanceNote || '',
    fuelAllowanceNote: rec.fuelAllowanceNote || '',
    overtimePayNote: rec.overtimePayNote || '',
    attendanceBonusNote: rec.attendanceBonusNote || '',
    revenueBonusNote: rec.revenueBonusNote || '',
    bhxh,
    bhyt,
    bhtn,
    bhtnld,
    companyCoversInsurance,
    pitTax,
    otherDeduction,
    allowance,
    bonus,
    grossIncome,
    insuranceTotal,
    deduction,
    netSalary,
  };
}

function openPayslipModal(rec) {
  const f = getNormalizedFields(rec);
  const monthSlash = /^\d{4}-\d{2}$/.test(rec.month || '')
    ? `${rec.month.slice(5, 7)}/${rec.month.slice(0, 4)}`
    : rec.month || '—';
  const insNote = f.companyCoversInsurance ? 'Công ty hỗ trợ' : 'Trừ vào lương';

  const bodyHtml = `
    <div class="kv-payslip-printable space-y-5" style="color: var(--kv-text);">
      <div class="text-center pb-3 border-b" style="border-color: var(--kv-border);">
        <h3 class="text-lg font-bold uppercase tracking-wide m-0">PHIẾU LƯƠNG NHÂN VIÊN VĂN PHÒNG</h3>
        <div class="text-sm font-semibold mt-1" style="color: var(--kv-accent);">CÔNG TY TNHH Keyvolume Group</div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Tháng:</span><strong class="tabular-nums">${escapeHtml(monthSlash)}</strong></div>
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Mã nhân viên:</span><strong>${escapeHtml(rec.employeeCode || '—')}</strong></div>
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Họ và tên:</span><strong>${escapeHtml(rec.employeeName)}</strong></div>
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Chức vụ:</span><span>${escapeHtml(rec.role || '—')}</span></div>
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Phòng ban:</span><span>${escapeHtml(rec.department || '—')}</span></div>
        <div class="flex gap-2"><span style="color:var(--kv-text-muted);min-width:110px;">Ngày thanh toán:</span><span class="tabular-nums">${rec.paymentDate ? escapeHtml(formatDateVN(rec.paymentDate)) : '—'}</span></div>
      </div>

      <div>
        <div class="text-sm font-bold mb-2">Chi tiết lương trong kỳ:</div>
        <table class="kv-payslip-table">
          <thead>
            <tr>
              <th style="width:40%;">Khoản mục</th>
              <th class="text-right" style="width:26%;">Số tiền (VNĐ)</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Lương cơ bản</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.baseSalary))}</td><td>${escapeHtml(f.baseSalaryNote)}</td></tr>
            <tr><td>Phụ cấp ăn trưa</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.mealAllowance))}</td><td>${escapeHtml(f.mealAllowanceNote)}</td></tr>
            <tr><td>Phụ cấp xăng xe</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.fuelAllowance))}</td><td>${escapeHtml(f.fuelAllowanceNote)}</td></tr>
            <tr><td>Tăng ca</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.overtimePay))}</td><td>${escapeHtml(f.overtimePayNote)}</td></tr>
            <tr><td>Thưởng chuyên cần</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.attendanceBonus))}</td><td>${escapeHtml(f.attendanceBonusNote)}</td></tr>
            <tr><td>${escapeHtml(f.revenueBonusLabel)}</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.revenueBonus))}</td><td>${escapeHtml(f.revenueBonusNote)}</td></tr>
            <tr style="background:var(--kv-surface-subtle);font-weight:700;">
              <td>Tổng thu nhập</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(f.grossIncome))}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <div class="text-sm font-bold mb-2">Các khoản khấu trừ:</div>
        <table class="kv-payslip-table">
          <thead>
            <tr>
              <th style="width:40%;">Khoản mục</th>
              <th class="text-right" style="width:26%;">Số tiền (VNĐ)</th>
              <th>Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>BHXH</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.bhxh))}</td><td>${f.bhxh > 0 ? insNote : ''}</td></tr>
            <tr><td>BHYT</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.bhyt))}</td><td>${f.bhyt > 0 ? insNote : ''}</td></tr>
            <tr><td>BHTN</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.bhtn))}</td><td>${f.bhtn > 0 ? insNote : ''}</td></tr>
            <tr><td>BHTNLĐ</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.bhtnld))}</td><td>${f.bhtnld > 0 ? insNote : ''}</td></tr>
            <tr><td>Thuế TNCN (nếu có)</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.pitTax))}</td><td></td></tr>
            ${f.otherDeduction > 0 ? `<tr><td>Khấu trừ khác</td><td class="text-right tabular-nums">${escapeHtml(formatVND(f.otherDeduction))}</td><td></td></tr>` : ''}
            <tr style="background:var(--kv-surface-subtle);font-weight:700;">
              <td>Tổng khấu trừ vào lương</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(f.deduction))}</td>
              <td class="font-normal text-xs">${f.companyCoversInsurance && f.insuranceTotal > 0 ? 'Đã loại trừ BH do công ty hỗ trợ' : ''}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2 border"
           style="background: var(--kv-accent-soft); border-color: rgba(47, 93, 80, 0.2);">
        <span class="text-sm font-bold uppercase">Lương thực nhận</span>
        <span class="text-xl font-bold tabular-nums" style="color: ${f.netSalary < 0 ? 'var(--kv-danger)' : 'var(--kv-accent)'};">
          ${escapeHtml(formatVND(f.netSalary))}
        </span>
      </div>

      ${rec.notes ? `<div class="text-xs" style="color:var(--kv-text-muted);"><strong>Ghi chú:</strong> ${escapeHtml(rec.notes)}</div>` : ''}

      <div class="grid grid-cols-2 gap-6 pt-4 text-center text-sm">
        <div>
          <div class="font-semibold">Người lập phiếu</div>
          <div class="text-xs mt-0.5" style="color:var(--kv-text-muted);">(Ký, ghi rõ họ tên)</div>
          <div class="h-14"></div>
          <div class="font-medium">${escapeHtml(rec.preparedBy || '')}</div>
        </div>
        <div>
          <div class="font-semibold">Người nhận lương</div>
          <div class="text-xs mt-0.5" style="color:var(--kv-text-muted);">(Ký, ghi rõ họ tên)</div>
          <div class="h-14"></div>
          <div class="font-medium">${escapeHtml(rec.employeeName)}</div>
        </div>
      </div>
    </div>
  `;

  openModal({
    title: `Phiếu lương — ${rec.employeeName}`,
    size: 'lg',
    bodyHtml,
    footerHtml: `
      <button type="button" class="kv-btn kv-btn-secondary kv-no-print" data-modal-close>Đóng</button>
      <button type="button" class="kv-btn kv-btn-primary kv-no-print" data-print-payslip>${icon('printer', 'w-4 h-4')} In / Lưu PDF</button>
    `,
    onMount(backdrop) {
      backdrop.querySelector('[data-print-payslip]')?.addEventListener('click', () => {
        window.print();
      });
    },
  });
}

export const payrollModule = {
  id: 'payroll',
  label: 'Bảng lương nhân viên',
  shortLabel: 'Bảng lương',
  description: 'Quản lý bảng lương & in phiếu lương theo mẫu Công ty TNHH Keyvolume Group.',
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
      const raw = existing || {
        month: state.month,
        employeeCode: '',
        employeeName: '',
        role: '',
        department: '',
        paymentDate: `${state.month}-05`,
        preparedBy: '',
        baseSalary: 0,
        mealAllowance: 0,
        fuelAllowance: 0,
        overtimePay: 0,
        attendanceBonus: 0,
        revenueBonus: 0,
        revenueBonusLabel: 'Doanh thu công ty + %',
        baseSalaryNote: 'Theo hợp đồng',
        mealAllowanceNote: '',
        fuelAllowanceNote: '',
        overtimePayNote: '',
        attendanceBonusNote: '',
        revenueBonusNote: '',
        bhxh: 0,
        bhyt: 0,
        bhtn: 0,
        bhtnld: 0,
        companyCoversInsurance: true,
        pitTax: 0,
        otherDeduction: 0,
        status: 'unpaid',
        notes: '',
      };
      const f = getNormalizedFields(raw);

      const bodyHtml = `
        <form id="payroll-form" class="space-y-5" novalidate>
          <div class="hidden rounded-lg px-3 py-2 text-xs font-medium"
               style="background:var(--kv-danger-bg);color:var(--kv-danger);border:1px solid var(--kv-danger-border);"
               data-form-error></div>

          <!-- 1. Thông tin nhân viên -->
          <div class="space-y-3">
            <div class="text-xs font-bold uppercase tracking-wider pb-1.5 border-b" style="color:var(--kv-accent);border-color:var(--kv-border);">
              1. Thông tin nhân viên
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="kv-label" for="pay-month">Kỳ lương <span style="color:var(--kv-danger);">*</span></label>
                <input id="pay-month" name="month" type="month" class="kv-input tabular-nums" value="${escapeHtml(raw.month)}" required />
              </div>
              <div>
                <label class="kv-label" for="pay-code">Mã nhân viên</label>
                <input id="pay-code" name="employeeCode" type="text" class="kv-input" maxlength="30"
                       placeholder="VD: NV01" value="${escapeHtml(raw.employeeCode || '')}" />
              </div>
              <div>
                <label class="kv-label" for="pay-date">Ngày thanh toán</label>
                <input id="pay-date" name="paymentDate" type="date" class="kv-input tabular-nums" value="${escapeHtml(raw.paymentDate || '')}" />
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="kv-label" for="pay-name">Họ và tên <span style="color:var(--kv-danger);">*</span></label>
                <input id="pay-name" name="employeeName" type="text" class="kv-input" maxlength="120"
                       placeholder="VD: Nguyễn Ngọc Thiên Thanh" value="${escapeHtml(raw.employeeName || '')}" required />
              </div>
              <div>
                <label class="kv-label" for="pay-role">Chức vụ</label>
                <input id="pay-role" name="role" type="text" class="kv-input" maxlength="100"
                       placeholder="VD: Phó giám đốc" value="${escapeHtml(raw.role || '')}" />
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="kv-label" for="pay-dept">Phòng ban</label>
                <input id="pay-dept" name="department" type="text" class="kv-input" maxlength="100"
                       placeholder="VD: Ban giám đốc" value="${escapeHtml(raw.department || '')}" />
              </div>
              <div>
                <label class="kv-label" for="pay-prep">Người lập phiếu</label>
                <input id="pay-prep" name="preparedBy" type="text" class="kv-input" maxlength="100"
                       placeholder="VD: Bùi Trọng Đức" value="${escapeHtml(raw.preparedBy || '')}" />
              </div>
            </div>
          </div>

          <!-- 2. Chi tiết lương trong kỳ -->
          <div class="space-y-2.5">
            <div class="text-xs font-bold uppercase tracking-wider pb-1.5 border-b" style="color:var(--kv-accent);border-color:var(--kv-border);">
              2. Chi tiết lương trong kỳ
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <label class="sm:col-span-4 text-xs font-medium" for="pay-base">Lương cơ bản</label>
              <input id="pay-base" name="baseSalary" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.baseSalary)}" data-money-input data-calc-field />
              <input name="baseSalaryNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="VD: Theo hợp đồng" value="${escapeHtml(f.baseSalaryNote)}" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <label class="sm:col-span-4 text-xs font-medium" for="pay-meal">Phụ cấp ăn trưa</label>
              <input id="pay-meal" name="mealAllowance" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.mealAllowance)}" data-money-input data-calc-field />
              <input name="mealAllowanceNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="VD: 30.000 1 ngày" value="${escapeHtml(f.mealAllowanceNote)}" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <label class="sm:col-span-4 text-xs font-medium" for="pay-fuel">Phụ cấp xăng xe</label>
              <input id="pay-fuel" name="fuelAllowance" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.fuelAllowance)}" data-money-input data-calc-field />
              <input name="fuelAllowanceNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="Ghi chú..." value="${escapeHtml(f.fuelAllowanceNote)}" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <label class="sm:col-span-4 text-xs font-medium" for="pay-ot">Tăng ca</label>
              <input id="pay-ot" name="overtimePay" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.overtimePay)}" data-money-input data-calc-field />
              <input name="overtimePayNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="VD: 24/11 x4 lương" value="${escapeHtml(f.overtimePayNote)}" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <label class="sm:col-span-4 text-xs font-medium" for="pay-att">Thưởng chuyên cần</label>
              <input id="pay-att" name="attendanceBonus" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.attendanceBonus)}" data-money-input data-calc-field />
              <input name="attendanceBonusNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="Ghi chú..." value="${escapeHtml(f.attendanceBonusNote)}" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input name="revenueBonusLabel" type="text" maxlength="80" class="sm:col-span-4 kv-input text-xs font-medium"
                     value="${escapeHtml(f.revenueBonusLabel)}" placeholder="Doanh thu công ty + %" />
              <input id="pay-rev" name="revenueBonus" type="text" inputmode="numeric" autocomplete="off" class="sm:col-span-4 kv-input tabular-nums text-right" value="${formatMoneyInput(f.revenueBonus)}" data-money-input data-calc-field />
              <input name="revenueBonusNote" type="text" class="sm:col-span-4 kv-input text-xs" placeholder="Ghi chú..." value="${escapeHtml(f.revenueBonusNote)}" />
            </div>

            <div class="rounded-lg px-3.5 py-2 flex items-center justify-between text-sm border"
                 style="background:var(--kv-surface-subtle);border-color:var(--kv-border);">
              <span style="color:var(--kv-text-muted);">Tổng thu nhập</span>
              <strong class="tabular-nums" data-gross-preview>0 ₫</strong>
            </div>
          </div>

          <!-- 3. Các khoản khấu trừ & Bảo hiểm -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b" style="border-color:var(--kv-border);">
              <span class="text-xs font-bold uppercase tracking-wider" style="color:var(--kv-accent);">3. Các khoản khấu trừ & Bảo hiểm</span>
              <button type="button" class="kv-btn kv-btn-secondary" style="padding:4px 10px;font-size:0.75rem;" data-auto-insurance>
                Tính nhanh BH theo lương CB
              </button>
            </div>

            <label class="flex items-center gap-2 text-xs font-medium cursor-pointer" style="color:var(--kv-text);">
              <input type="checkbox" name="companyCoversInsurance" ${f.companyCoversInsurance ? 'checked' : ''} data-calc-field />
              <span>Công ty hỗ trợ BHXH / BHYT / BHTN / BHTNLĐ (không trừ vào lương thực nhận)</span>
            </label>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label class="kv-label" for="pay-bhxh">BHXH (₫)</label>
                <input id="pay-bhxh" name="bhxh" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.bhxh)}" data-money-input data-calc-field />
              </div>
              <div>
                <label class="kv-label" for="pay-bhyt">BHYT (₫)</label>
                <input id="pay-bhyt" name="bhyt" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.bhyt)}" data-money-input data-calc-field />
              </div>
              <div>
                <label class="kv-label" for="pay-bhtn">BHTN (₫)</label>
                <input id="pay-bhtn" name="bhtn" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.bhtn)}" data-money-input data-calc-field />
              </div>
              <div>
                <label class="kv-label" for="pay-bhtnld">BHTNLĐ (₫)</label>
                <input id="pay-bhtnld" name="bhtnld" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.bhtnld)}" data-money-input data-calc-field />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="kv-label" for="pay-pit">Thuế TNCN (₫)</label>
                <input id="pay-pit" name="pitTax" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.pitTax)}" data-money-input data-calc-field />
              </div>
              <div>
                <label class="kv-label" for="pay-other-ded">Khấu trừ khác / Tạm ứng (₫)</label>
                <input id="pay-other-ded" name="otherDeduction" type="text" inputmode="numeric" autocomplete="off" class="kv-input tabular-nums text-right" value="${formatMoneyInput(f.otherDeduction)}" data-money-input data-calc-field />
              </div>
            </div>
          </div>

          <!-- Summary box -->
          <div class="rounded-lg px-4 py-3 space-y-1.5 border"
               style="background: var(--kv-accent-soft); border-color: rgba(47, 93, 80, 0.2);">
            <div class="flex items-center justify-between text-xs" style="color:var(--kv-text-muted);">
              <span>Tổng khấu trừ vào lương</span>
              <span class="tabular-nums font-medium" data-ded-preview>0 ₫</span>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1 border-t" style="border-color: rgba(47, 93, 80, 0.14);">
              <span class="text-sm font-bold" style="color: var(--kv-text);">Lương thực nhận</span>
              <span class="text-xl font-bold tabular-nums" data-net-preview style="color: var(--kv-accent);">0 ₫</span>
            </div>
          </div>
          <div class="hidden text-xs font-medium" style="color: var(--kv-danger);" data-net-warning>
            Cảnh báo: Tổng khấu trừ đang lớn hơn tổng thu nhập (lương thực nhận âm).
          </div>

          <div>
            <label class="kv-label" for="pay-notes">Ghi chú chung</label>
            <textarea id="pay-notes" name="notes" rows="2" class="kv-textarea" maxlength="500"
                      placeholder="Ghi chú thêm...">${escapeHtml(raw.notes || '')}</textarea>
          </div>
        </form>
      `;

      const footerHtml = `
        <button type="button" class="kv-btn kv-btn-secondary" data-modal-close>Hủy</button>
        <button type="submit" form="payroll-form" class="kv-btn kv-btn-primary">${isEdit ? 'Lưu thay đổi' : 'Thêm nhân viên'}</button>
      `;

      openModal({
        title: isEdit ? 'Chỉnh sửa phiếu lương nhân viên' : 'Thêm nhân viên vào bảng lương',
        size: 'lg',
        bodyHtml,
        footerHtml,
        onMount(backdrop) {
          const form = backdrop.querySelector('#payroll-form');
          const errBox = backdrop.querySelector('[data-form-error]');
          const grossPreview = backdrop.querySelector('[data-gross-preview]');
          const dedPreview = backdrop.querySelector('[data-ded-preview]');
          const netPreview = backdrop.querySelector('[data-net-preview]');
          const netWarning = backdrop.querySelector('[data-net-warning]');

          const recalc = () => {
            const p = calcPreview(form);
            if (grossPreview) grossPreview.textContent = formatVND(p.grossIncome);
            if (dedPreview) {
              dedPreview.textContent = p.companyCovers && p.insuranceTotal > 0
                ? `${formatVND(p.totalDeduction)} (BH ${formatVND(p.insuranceTotal)}: Công ty hỗ trợ)`
                : formatVND(p.totalDeduction);
            }
            if (netPreview) {
              netPreview.textContent = formatVND(p.netSalary);
              netPreview.style.color = p.netSalary < 0 ? 'var(--kv-danger)' : 'var(--kv-accent)';
            }
            if (netWarning) netWarning.classList.toggle('hidden', p.netSalary >= 0);
          };

          backdrop.querySelector('[data-auto-insurance]')?.addEventListener('click', () => {
            const base = num(form.baseSalary.value);
            form.bhxh.value = formatMoneyInput(Math.round(base * 0.25));
            form.bhyt.value = formatMoneyInput(Math.round(base * 0.045));
            form.bhtn.value = formatMoneyInput(Math.round(base * 0.02));
            form.bhtnld.value = formatMoneyInput(Math.round(base * 0.005));
            recalc();
          });

          attachMoneyInputs(form);

          form?.querySelectorAll('[data-calc-field]').forEach((el) => {
            el.addEventListener('input', recalc);
            el.addEventListener('change', recalc);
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
              department: String(fd.get('department') || '').trim(),
              paymentDate: String(fd.get('paymentDate') || '').trim(),
              preparedBy: String(fd.get('preparedBy') || '').trim(),
              baseSalary: num(fd.get('baseSalary')),
              mealAllowance: num(fd.get('mealAllowance')),
              fuelAllowance: num(fd.get('fuelAllowance')),
              overtimePay: num(fd.get('overtimePay')),
              attendanceBonus: num(fd.get('attendanceBonus')),
              revenueBonus: num(fd.get('revenueBonus')),
              revenueBonusLabel: String(fd.get('revenueBonusLabel') || '').trim() || 'Doanh thu công ty + %',
              baseSalaryNote: String(fd.get('baseSalaryNote') || '').trim(),
              mealAllowanceNote: String(fd.get('mealAllowanceNote') || '').trim(),
              fuelAllowanceNote: String(fd.get('fuelAllowanceNote') || '').trim(),
              overtimePayNote: String(fd.get('overtimePayNote') || '').trim(),
              attendanceBonusNote: String(fd.get('attendanceBonusNote') || '').trim(),
              revenueBonusNote: String(fd.get('revenueBonusNote') || '').trim(),
              bhxh: num(fd.get('bhxh')),
              bhyt: num(fd.get('bhyt')),
              bhtn: num(fd.get('bhtn')),
              bhtnld: num(fd.get('bhtnld')),
              companyCoversInsurance: Boolean(form.companyCoversInsurance.checked),
              pitTax: num(fd.get('pitTax')),
              otherDeduction: num(fd.get('otherDeduction')),
              notes: String(fd.get('notes') || '').trim(),
            };

            try {
              if (isEdit) {
                await store.updatePayroll(existing.id, payload);
                showToast('Đã cập nhật phiếu lương nhân viên.', 'success');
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
          const f = getNormalizedFields(rec);
          const isPaid = rec.status === 'paid';
          const netColor = f.netSalary < 0 ? 'var(--kv-danger)' : 'var(--kv-text)';
          const subLine = [rec.employeeCode, rec.role, rec.department].filter(Boolean).join(' · ');

          return `
            <tr>
              <td>
                <div class="font-semibold" style="color: var(--kv-text);">${escapeHtml(rec.employeeName)}</div>
                <div class="text-xs mt-0.5" style="color: var(--kv-text-muted);">${escapeHtml(subLine || 'Chưa ghi vị trí')}</div>
              </td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(f.baseSalary))}</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(f.allowance))}</td>
              <td class="text-right tabular-nums">${escapeHtml(formatVND(f.bonus))}</td>
              <td class="text-right tabular-nums">
                <div style="color: ${f.deduction > 0 ? 'var(--kv-danger)' : 'var(--kv-text-muted)'};">
                  ${f.deduction > 0 ? `-${escapeHtml(formatVND(f.deduction))}` : '0 ₫'}
                </div>
                ${f.companyCoversInsurance && f.insuranceTotal > 0
                  ? `<div class="text-[11px]" style="color:var(--kv-success);">BH: Cty hỗ trợ</div>`
                  : ''}
              </td>
              <td class="text-right tabular-nums font-bold" style="color: ${netColor};">${escapeHtml(formatVND(f.netSalary))}</td>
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
                  <button type="button" class="kv-btn-icon" data-action="view-payslip" data-id="${escapeHtml(rec.id)}" title="Xem / In phiếu lương" aria-label="Xem phiếu lương">
                    ${icon('fileText', 'w-4 h-4')}
                  </button>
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
            <table class="kv-table" style="min-width: 880px;">
              <thead>
                <tr>
                  <th>Nhân viên</th>
                  <th class="text-right">Lương CB</th>
                  <th class="text-right">Phụ cấp</th>
                  <th class="text-right">Tăng ca & Thưởng</th>
                  <th class="text-right">Khấu trừ</th>
                  <th class="text-right">Thực nhận</th>
                  <th class="text-center">Trạng thái</th>
                  <th class="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
          <div class="px-4 py-2.5 text-xs border-t" style="border-color: var(--kv-border); background: var(--kv-surface-subtle); color: var(--kv-text-muted);">
            Mẹo: Bấm biểu tượng phiếu lương ở cột Thao tác để <strong>Xem / In phiếu lương</strong> theo mẫu Công ty TNHH Keyvolume Group.
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="kv-page-enter space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold tracking-tight m-0" style="color: var(--kv-text);">Bảng lương nhân viên</h1>
            <p class="text-sm mt-1 mb-0" style="color: var(--kv-text-muted);">Theo mẫu Phiếu lương nhân viên văn phòng — CÔNG TY TNHH Keyvolume Group.</p>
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
                       placeholder="Tên, mã nhân viên, chức vụ, phòng ban..." data-filter-query />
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
      } else if (action === 'view-payslip' && id) {
        const existing = store.getState().payroll.find((r) => r.id === id);
        if (existing) openPayslipModal(existing);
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
