/**
 * Cấu hình trung tâm — DASHBOARD QUẢN TRỊ (KeyVolume Group)
 */

export const APP_NAME = 'DASHBOARD QUẢN TRỊ - KeyVolume Group';
export const APP_SHORT_NAME = 'DASHBOARD QUẢN TRỊ';
export const ORG_NAME = 'KeyVolume Group';
export const SCHEMA_VERSION = '1.0.0';
export const STORAGE_KEY = 'kv_dashboard_data_v1';

/**
 * Adapter lưu trữ đang kích hoạt:
 * - "localStorage" (Phase 1 MVP)
 * - "googleSheets" (Phase 2 — điền GOOGLE_SHEETS_CONFIG bên dưới)
 */
export const ACTIVE_ADAPTER = 'localStorage';

/** Ngưỡng cảnh báo hóa đơn sắp đến hạn (số ngày từ hôm nay) */
export const DUE_SOON_DAYS = 5;

/** Cấu hình Phase 2 cho Google Sheets + Google Apps Script Web App */
export const GOOGLE_SHEETS_CONFIG = {
  endpoint: '',
  token: '',
};

/** Nhãn tiếng Việt — Nhóm Lịch & Công việc */
export const SCHEDULE_CATEGORIES = {
  teaching: { label: 'Lịch dạy', badgeClass: 'kv-badge-accent' },
  task: { label: 'Công việc', badgeClass: 'kv-badge-info' },
  meeting: { label: 'Họp', badgeClass: 'kv-badge-warning' },
};

/** Nhãn tiếng Việt — Trạng thái Lịch & Công việc */
export const SCHEDULE_STATUSES = {
  pending: { label: 'Chưa hoàn thành', badgeClass: 'kv-badge-warning' },
  completed: { label: 'Đã hoàn thành', badgeClass: 'kv-badge-success' },
};

/** Nhãn tiếng Việt — Danh mục Hóa đơn & Chi phí định kỳ */
export const BILL_CATEGORIES = {
  utilities: { label: 'Điện / Nước', badgeClass: 'kv-badge-info' },
  internet: { label: 'Internet', badgeClass: 'kv-badge-neutral' },
  rent: { label: 'Thuê văn phòng', badgeClass: 'kv-badge-accent' },
  insurance: { label: 'BHXH', badgeClass: 'kv-badge-warning' },
  tax: { label: 'Thuế', badgeClass: 'kv-badge-danger' },
  other: { label: 'Khác', badgeClass: 'kv-badge-neutral' },
};

/** Nhãn tiếng Việt — Chu kỳ lặp hóa đơn */
export const BILL_RECURRENCES = {
  monthly: 'Hàng tháng',
  quarterly: 'Hàng quý',
  yearly: 'Hàng năm',
  one_time: 'Một lần',
};
