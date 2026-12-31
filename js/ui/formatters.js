/**
 * Formatters, date helpers & XSS escaping dùng chung
 */

const vndFormatter = new Intl.NumberFormat('vi-VN');

export function formatVND(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0 ₫';
  return `${vndFormatter.format(Math.round(num))} ₫`;
}

/** Format giá trị tiền cho ô input (VD: 15000000 -> "15.000.000", rỗng -> "") */
export function formatMoneyInput(value) {
  if (value === '' || value === null || value === undefined) return '';
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return vndFormatter.format(Number(digits));
}

/** Parse giá trị tiền từ ô input có dấu chấm phân cách (VD: "15.000.000" -> 15000000, rỗng -> null) */
export function parseMoneyInput(value) {
  if (value === null || value === undefined) return null;
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return null;
  return Number(digits);
}

/** Tự động định dạng dấu chấm hàng nghìn khi gõ/dán và giữ đúng vị trí con trỏ */
export function attachMoneyInputs(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('input[data-money-input]').forEach((input) => {
    input.addEventListener('input', () => {
      const prevValue = input.value;
      const prevPos = input.selectionStart ?? prevValue.length;
      const digitsBeforeCaret = prevValue.slice(0, prevPos).replace(/\D/g, '').length;

      const formatted = formatMoneyInput(prevValue);
      if (formatted === prevValue) return;
      input.value = formatted;

      if (document.activeElement === input && typeof input.setSelectionRange === 'function') {
        let nextPos = 0;
        let seenDigits = 0;
        while (nextPos < formatted.length && seenDigits < digitsBeforeCaret) {
          if (/\d/.test(formatted[nextPos])) seenDigits += 1;
          nextPos += 1;
        }
        input.setSelectionRange(nextPos, nextPos);
      }
    });
  });
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

/** Trả về YYYY-MM-DD theo giờ máy tính */
export function getTodayIso(dateObj = new Date()) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
}

/** Trả về YYYY-MM theo giờ máy tính */
export function getCurrentMonth(dateObj = new Date()) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}`;
}

/** Chuyển YYYY-MM-DD -> dd/MM/yyyy */
export function formatDateVN(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** Chuyển YYYY-MM -> Tháng MM/YYYY */
export function formatMonthVN(monthStr) {
  if (!monthStr || typeof monthStr !== 'string') return '—';
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr);
  if (!match) return monthStr;
  return `Tháng ${match[2]}/${match[1]}`;
}

/**
 * Tính chênh lệch ngày lịch thuần (targetIso - baseIso) theo UTC để không lệch múi giờ.
 */
export function diffDays(targetIso, baseIso = getTodayIso()) {
  const parse = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  const msPerDay = 86400000;
  return Math.round((parse(targetIso) - parse(baseIso)) / msPerDay);
}

/**
 * Tính trạng thái đến hạn của hóa đơn định kỳ
 * @returns {"paid" | "overdue" | "due_soon" | "upcoming"}
 */
export function getBillDueState(bill, todayIso = getTodayIso(), dueSoonDays = 5) {
  if (bill.status === 'paid') return 'paid';
  const delta = diffDays(bill.dueDate, todayIso);
  if (delta < 0) return 'overdue';
  if (delta <= dueSoonDays) return 'due_soon';
  return 'upcoming';
}

/** Mô tả thân thiện số ngày còn lại / trễ hạn */
export function formatDueDeltaLabel(dueDate, todayIso = getTodayIso()) {
  const delta = diffDays(dueDate, todayIso);
  if (delta < 0) return `Trễ ${Math.abs(delta)} ngày`;
  if (delta === 0) return 'Hôm nay';
  if (delta === 1) return 'Ngày mai';
  return `Còn ${delta} ngày`;
}

/** Escape HTML chống XSS khi render template */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Bỏ dấu tiếng Việt để tìm kiếm linh hoạt hơn */
export function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}
