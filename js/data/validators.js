/**
 * Validation & Normalization chuẩn theo specs/001-dashboard-quan-tri-mvp/data-model.md
 */
import { SCHEMA_VERSION } from '../config.js';

const SCHEDULE_CATEGORY_SET = new Set(['teaching', 'task', 'meeting']);
const SCHEDULE_STATUS_SET = new Set(['pending', 'completed']);
const PAYROLL_STATUS_SET = new Set(['unpaid', 'paid']);
const BILL_CATEGORY_SET = new Set(['utilities', 'internet', 'rent', 'insurance', 'tax', 'other']);
const BILL_RECURRENCE_SET = new Set(['monthly', 'quarterly', 'yearly', 'one_time']);
const BILL_STATUS_SET = new Set(['unpaid', 'paid']);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const TIME_HM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isValidIsoDateTime(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  return !Number.isNaN(Date.parse(value));
}

function normalizeString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseNonNegativeInt(value, label, errors, { allowNull = false, defaultValue = 0 } = {}) {
  if (value === null || value === undefined || value === '') {
    if (allowNull) return null;
    return defaultValue;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
    errors.push(`${label} phải là số nguyên không âm.`);
    return allowNull ? null : 0;
  }
  return num;
}

export function computeNetSalary(record) {
  return (
    (Number(record.baseSalary) || 0) +
    (Number(record.allowance) || 0) +
    (Number(record.bonus) || 0) -
    (Number(record.deduction) || 0)
  );
}

/**
 * Validate & chuẩn hóa một ScheduleItem (dùng cho CRUD và Import)
 */
export function validateScheduleItem(raw, { requireId = true } = {}) {
  const errors = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Mục lịch không phải object hợp lệ.'], value: null };
  }

  const id = normalizeString(raw.id);
  if (requireId && !id) errors.push('Thiếu mã định danh (id) của mục lịch.');

  const title = normalizeString(raw.title);
  if (!title || title.length > 160) {
    errors.push('Tiêu đề phải từ 1 đến 160 ký tự.');
  }

  const category = normalizeString(raw.category);
  if (!SCHEDULE_CATEGORY_SET.has(category)) {
    errors.push('Nhóm lịch phải là teaching, task hoặc meeting.');
  }

  const date = normalizeString(raw.date);
  if (!isValidIsoDate(date)) {
    errors.push('Ngày phải đúng định dạng YYYY-MM-DD hợp lệ.');
  }

  const startTime = normalizeString(raw.startTime);
  const endTime = normalizeString(raw.endTime);
  if (startTime && !TIME_HM_RE.test(startTime)) {
    errors.push('Giờ bắt đầu phải đúng định dạng HH:mm.');
  }
  if (endTime && !TIME_HM_RE.test(endTime)) {
    errors.push('Giờ kết thúc phải đúng định dạng HH:mm.');
  }
  if (startTime && endTime && TIME_HM_RE.test(startTime) && TIME_HM_RE.test(endTime) && endTime < startTime) {
    errors.push('Giờ kết thúc phải lớn hơn hoặc bằng giờ bắt đầu.');
  }

  const assignee = normalizeString(raw.assignee);
  if (assignee.length > 100) errors.push('Người phụ trách tối đa 100 ký tự.');

  const location = normalizeString(raw.location);
  if (location.length > 160) errors.push('Địa điểm tối đa 160 ký tự.');

  const notes = normalizeString(raw.notes);
  if (notes.length > 500) errors.push('Ghi chú tối đa 500 ký tự.');

  const status = normalizeString(raw.status || 'pending');
  if (!SCHEDULE_STATUS_SET.has(status)) {
    errors.push('Trạng thái lịch phải là pending hoặc completed.');
  }

  let completedAt = raw.completedAt ?? null;
  if (status === 'pending') {
    completedAt = null;
  } else if (completedAt !== null && !isValidIsoDateTime(completedAt)) {
    errors.push('completedAt không phải thời gian ISO hợp lệ.');
  }

  const nowIso = new Date().toISOString();
  const createdAt = raw.createdAt === undefined ? nowIso : raw.createdAt;
  const updatedAt = raw.updatedAt === undefined ? nowIso : raw.updatedAt;
  if (!isValidIsoDateTime(createdAt) || !isValidIsoDateTime(updatedAt)) {
    errors.push('createdAt / updatedAt phải là thời gian ISO hợp lệ.');
  }

  return {
    valid: errors.length === 0,
    errors,
    value: {
      id,
      title,
      category,
      date,
      startTime,
      endTime,
      assignee,
      location,
      notes,
      status,
      completedAt,
      createdAt,
      updatedAt,
    },
  };
}

/**
 * Validate & chuẩn hóa một PayrollRecord
 */
export function validatePayrollRecord(raw, { requireId = true } = {}) {
  const errors = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Bản ghi lương không phải object hợp lệ.'], value: null };
  }

  const id = normalizeString(raw.id);
  if (requireId && !id) errors.push('Thiếu mã định danh (id) của bản ghi lương.');

  const month = normalizeString(raw.month);
  if (!ISO_MONTH_RE.test(month)) {
    errors.push('Kỳ lương phải đúng định dạng YYYY-MM.');
  }

  const employeeCode = normalizeString(raw.employeeCode);
  if (employeeCode.length > 30) errors.push('Mã nhân viên tối đa 30 ký tự.');

  const employeeName = normalizeString(raw.employeeName);
  if (!employeeName || employeeName.length > 120) {
    errors.push('Tên nhân viên phải từ 1 đến 120 ký tự.');
  }

  const role = normalizeString(raw.role);
  if (role.length > 100) errors.push('Chức vụ tối đa 100 ký tự.');

  const baseSalary = parseNonNegativeInt(raw.baseSalary, 'Lương cứng', errors);
  const allowance = parseNonNegativeInt(raw.allowance, 'Phụ cấp', errors);
  const bonus = parseNonNegativeInt(raw.bonus, 'Thưởng', errors);
  const deduction = parseNonNegativeInt(raw.deduction, 'Khấu trừ', errors);

  const status = normalizeString(raw.status || 'unpaid');
  if (!PAYROLL_STATUS_SET.has(status)) {
    errors.push('Trạng thái lương phải là unpaid hoặc paid.');
  }

  let paidAt = raw.paidAt ?? null;
  if (status === 'unpaid') {
    paidAt = null;
  } else if (paidAt !== null && !isValidIsoDateTime(paidAt)) {
    errors.push('paidAt không phải thời gian ISO hợp lệ.');
  }

  const notes = normalizeString(raw.notes);
  if (notes.length > 500) errors.push('Ghi chú tối đa 500 ký tự.');

  const nowIso = new Date().toISOString();
  const createdAt = raw.createdAt === undefined ? nowIso : raw.createdAt;
  const updatedAt = raw.updatedAt === undefined ? nowIso : raw.updatedAt;
  if (!isValidIsoDateTime(createdAt) || !isValidIsoDateTime(updatedAt)) {
    errors.push('createdAt / updatedAt phải là thời gian ISO hợp lệ.');
  }

  const netSalary = computeNetSalary({ baseSalary, allowance, bonus, deduction });

  return {
    valid: errors.length === 0,
    errors,
    value: {
      id,
      month,
      employeeCode,
      employeeName,
      role,
      baseSalary,
      allowance,
      bonus,
      deduction,
      netSalary,
      status,
      paidAt,
      notes,
      createdAt,
      updatedAt,
    },
  };
}

/**
 * Validate & chuẩn hóa một RecurringBill
 * Hỗ trợ tương thích ngược dữ liệu cũ (expectedAmount/actualAmount -> amount)
 */
export function validateBillRecord(raw, { requireId = true } = {}) {
  const errors = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Hóa đơn không phải object hợp lệ.'], value: null };
  }

  const id = normalizeString(raw.id);
  if (requireId && !id) errors.push('Thiếu mã định danh (id) của hóa đơn.');

  const name = normalizeString(raw.name);
  if (!name || name.length > 160) {
    errors.push('Tên hóa đơn phải từ 1 đến 160 ký tự.');
  }

  const category = normalizeString(raw.category);
  if (!BILL_CATEGORY_SET.has(category)) {
    errors.push('Danh mục hóa đơn không hợp lệ.');
  }

  const recurrence = normalizeString(raw.recurrence || 'monthly');
  if (!BILL_RECURRENCE_SET.has(recurrence)) {
    errors.push('Chu kỳ lặp không hợp lệ.');
  }

  const dueDate = normalizeString(raw.dueDate);
  if (!isValidIsoDate(dueDate)) {
    errors.push('Hạn đóng kỳ hiện tại phải đúng định dạng YYYY-MM-DD hợp lệ.');
  }

  const rawBillingMonth = normalizeString(raw.billingMonth);
  const billingMonth = rawBillingMonth || (isValidIsoDate(dueDate) ? dueDate.slice(0, 7) : '');
  if (!ISO_MONTH_RE.test(billingMonth)) {
    errors.push('Kỳ hóa đơn phải đúng định dạng YYYY-MM.');
  }

  const rawStartDate = normalizeString(raw.startDate);
  const startDate = rawStartDate || (isValidIsoDate(dueDate) ? dueDate : '');
  if (!isValidIsoDate(startDate)) {
    errors.push('Ngày bắt đầu phải đúng định dạng YYYY-MM-DD hợp lệ.');
  }

  let endDate = raw.endDate === null || raw.endDate === undefined || raw.endDate === ''
    ? null
    : normalizeString(raw.endDate);
  if (endDate !== null) {
    if (!isValidIsoDate(endDate)) {
      errors.push('Ngày kết thúc hợp đồng phải đúng định dạng YYYY-MM-DD hợp lệ.');
    } else if (isValidIsoDate(startDate) && endDate < startDate) {
      errors.push('Ngày kết thúc hợp đồng phải lớn hơn hoặc bằng ngày bắt đầu.');
    }
  }

  const fallbackDueDay = isValidIsoDate(dueDate) ? Number(dueDate.slice(8, 10)) : 1;
  let dueDay = raw.dueDay === null || raw.dueDay === undefined || raw.dueDay === ''
    ? fallbackDueDay
    : Number(raw.dueDay);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    errors.push('Ngày nhắc đóng mỗi kỳ phải là số nguyên từ 1 đến 31.');
    dueDay = fallbackDueDay;
  }

  const status = normalizeString(raw.status || 'unpaid');
  if (!BILL_STATUS_SET.has(status)) {
    errors.push('Trạng thái hóa đơn phải là unpaid hoặc paid.');
  }

  // Tương thích ngược: dữ liệu cũ có expectedAmount / actualAmount
  const legacyAmount =
    raw.actualAmount !== null && raw.actualAmount !== undefined && raw.actualAmount !== ''
      ? raw.actualAmount
      : raw.expectedAmount;
  const amountSource = raw.amount !== undefined ? raw.amount : legacyAmount;
  const isUtilitiesUnpaid = category === 'utilities' && status === 'unpaid';
  const amount = parseNonNegativeInt(amountSource, 'Số tiền thực đóng', errors, {
    allowNull: isUtilitiesUnpaid || status === 'unpaid',
    defaultValue: 0,
  });
  if (status === 'paid' && (amount === null || amountSource === '' || amountSource === null || amountSource === undefined)) {
    errors.push('Hóa đơn đã đóng cần có số tiền thực đóng.');
  } else if (status === 'unpaid' && amount === null && category !== 'utilities') {
    errors.push('Vui lòng nhập số tiền thực đóng (chỉ danh mục Điện / Nước mới được để trống).');
  }

  const seriesId = normalizeString(raw.seriesId) || id;

  let paidAt = raw.paidAt ?? null;
  if (status === 'unpaid') {
    paidAt = null;
  } else if (paidAt !== null && !isValidIsoDateTime(paidAt)) {
    errors.push('paidAt không phải thời gian ISO hợp lệ.');
  }

  const provider = normalizeString(raw.provider);
  if (provider.length > 120) errors.push('Nhà cung cấp tối đa 120 ký tự.');

  const notes = normalizeString(raw.notes);
  if (notes.length > 500) errors.push('Ghi chú tối đa 500 ký tự.');

  const nowIso = new Date().toISOString();
  const createdAt = raw.createdAt === undefined ? nowIso : raw.createdAt;
  const updatedAt = raw.updatedAt === undefined ? nowIso : raw.updatedAt;
  if (!isValidIsoDateTime(createdAt) || !isValidIsoDateTime(updatedAt)) {
    errors.push('createdAt / updatedAt phải là thời gian ISO hợp lệ.');
  }

  return {
    valid: errors.length === 0,
    errors,
    value: {
      id,
      seriesId,
      name,
      category,
      billingMonth,
      startDate,
      endDate,
      dueDay,
      dueDate,
      recurrence,
      amount,
      status,
      paidAt,
      provider,
      notes,
      createdAt,
      updatedAt,
    },
  };
}

/**
 * Validate toàn bộ BackupPayload (all-or-nothing)
 */
export function validateBackupPayload(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['File JSON phải là một object hợp lệ.'], value: null };
  }

  if (raw.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`Phiên bản dữ liệu (schemaVersion) không tương thích: nhận "${String(raw.schemaVersion)}", cần "${SCHEMA_VERSION}".`);
  }

  const appName = normalizeString(raw.appName);
  if (!appName) {
    errors.push('Thiếu trường appName trong gói dữ liệu.');
  }

  const exportedAt = raw.exportedAt;
  if (!isValidIsoDateTime(exportedAt)) {
    errors.push('Trường exportedAt không phải thời gian ISO-8601 hợp lệ.');
  }

  if (!raw.data || typeof raw.data !== 'object' || Array.isArray(raw.data)) {
    errors.push('Thiếu đối tượng data trong file sao lưu.');
    return { valid: false, errors, value: null };
  }

  if (!Array.isArray(raw.data.schedules)) errors.push('data.schedules phải là một mảng.');
  if (!Array.isArray(raw.data.payroll)) errors.push('data.payroll phải là một mảng.');
  if (!Array.isArray(raw.data.bills)) errors.push('data.bills phải là một mảng.');
  if (errors.length > 0) {
    return { valid: false, errors, value: null };
  }

  const schedules = [];
  const payroll = [];
  const bills = [];

  raw.data.schedules.forEach((item, idx) => {
    const res = validateScheduleItem(item, { requireId: true });
    if (!res.valid) {
      errors.push(`schedules[${idx}]: ${res.errors.join(' ')}`);
    } else {
      schedules.push(res.value);
    }
  });

  raw.data.payroll.forEach((item, idx) => {
    const res = validatePayrollRecord(item, { requireId: true });
    if (!res.valid) {
      errors.push(`payroll[${idx}]: ${res.errors.join(' ')}`);
    } else {
      payroll.push(res.value);
    }
  });

  raw.data.bills.forEach((item, idx) => {
    const res = validateBillRecord(item, { requireId: true });
    if (!res.valid) {
      errors.push(`bills[${idx}]: ${res.errors.join(' ')}`);
    } else {
      bills.push(res.value);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    value: {
      schemaVersion: SCHEMA_VERSION,
      appName,
      exportedAt,
      data: { schedules, payroll, bills },
    },
  };
}
