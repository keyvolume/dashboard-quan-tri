# Interface Contracts: Store, StorageAdapter, ModuleRegistry & Google Sheets Phase 2

**Feature**: `001-dashboard-quan-tri-mvp` | **Date**: `2026-12-31`

Tài liệu này định nghĩa các hợp đồng giao tiếp nội bộ và hợp đồng tích hợp tương lai với **Google Sheets + Google Apps Script** (Phase 2).

---

## 1. `StorageAdapter` Contract (`js/data/adapters/storageAdapter.js`)

Mọi adapter lưu trữ (Phase 1 `LocalStorageAdapter`, Phase 2 `GoogleSheetsAdapter` hoặc `SupabaseAdapter`) **MUST** triển khai đầy đủ 4 phương thức bất đồng bộ sau:

```js
/**
 * @interface StorageAdapter
 * @property {string} name - Tên adapter (vd: "localStorage", "googleSheets")
 * @method loadAll() -> Promise<BackupPayload | null>
 *   Trả về BackupPayload hiện có hoặc null nếu kho lưu trữ trống.
 * @method saveAll(payload: BackupPayload) -> Promise<void>
 *   Ghi đè toàn bộ BackupPayload (dùng cho Import JSON, Reset, Init seed).
 * @method saveCollection(key: "schedules" | "payroll" | "bills", items: Array<object>) -> Promise<void>
 *   Cập nhật riêng 1 collection sau mỗi thao tác CRUD/toggle để tối ưu khi gọi API.
 * @method clear() -> Promise<void>
 *   Xóa dữ liệu cục bộ (chủ yếu phục vụ kiểm thử hoặc reset).
 */
```

---

## 2. `Store` Service Contract (`js/data/store.js`)

Các module giao diện (`js/modules/*`) **chỉ được phép** gọi qua các phương thức của `store`:

### Khởi tạo & Theo dõi thay đổi
- `store.init() -> Promise<{ recoveredFromError: boolean, source: string }>`
  - Đọc từ adapter; nếu `null` thì nạp dữ liệu mẫu từ `seed.js` và lưu lại.
  - Nếu dữ liệu trong `localStorage` bị lỗi JSON/sai schema, tự bật cờ `recoveredFromError = true` và nạp lại seed tạm trên bộ nhớ để ứng dụng không trắng trang.
- `store.subscribe(listener: (state) => void) -> () => void`
  - Đăng ký hàm callback mỗi khi dữ liệu thay đổi; trả về hàm hủy đăng ký (`unsubscribe`).
- `store.getState() -> { schedules, payroll, bills, meta }`
  - Trả về bản sao dữ liệu an toàn (tránh UI mutate trực tiếp state gốc).

### Tổng hợp Tổng quan (Dashboard)
- `store.getDashboardSummary({ month, todayIso, dueSoonDays }) -> DashboardSummary`
  - Trả về:
    - `schedule`: `{ pendingCount, dueTodayCount, dueNext7DaysCount, upcomingItems[] }` (tối đa 5 mục gần nhất)
    - `payroll`: `{ month, totalFund, paidTotal, unpaidTotal, paidCount, unpaidCount, totalCount }`
    - `bills`: `{ overdueCount, dueSoonCount, attentionCount, attentionAmount, attentionItems[] }` (tối đa 5 mục ưu tiên quá hạn trước, rồi sắp đến hạn)

### CRUD & Toggle — Lịch & Công việc (`schedules`)
- `store.listSchedules(filters?: { category?, status?, query? }) -> ScheduleItem[]`
- `store.addSchedule(input) -> Promise<ScheduleItem>`
- `store.updateSchedule(id, patch) -> Promise<ScheduleItem>`
- `store.deleteSchedule(id) -> Promise<boolean>`
- `store.toggleScheduleStatus(id) -> Promise<ScheduleItem>`

### CRUD & Toggle — Bảng lương (`payroll`)
- `store.listPayroll(filters?: { month?, status?, query? }) -> PayrollRecord[]`
- `store.getPayrollSummary(month) -> { month, totalFund, paidTotal, unpaidTotal, paidCount, unpaidCount, totalCount }`
- `store.addPayroll(input) -> Promise<PayrollRecord>` (tự tính `netSalary`)
- `store.updatePayroll(id, patch) -> Promise<PayrollRecord>` (tự tính lại `netSalary`)
- `store.deletePayroll(id) -> Promise<boolean>`
- `store.togglePayrollStatus(id) -> Promise<PayrollRecord>` (cập nhật `paidAt`)

### CRUD & Toggle — Hóa đơn định kỳ (`bills`)
- `store.listBills(filters?: { category?, status?, billingMonth?, query? }) -> RecurringBill[]`
- `store.getBillsSummary(items) -> { expectedTotal, actualPaidTotal, unpaidExpectedTotal, overdueCount, dueSoonCount }`
- `store.addBill(input) -> Promise<RecurringBill>`
- `store.updateBill(id, patch) -> Promise<RecurringBill>`
- `store.deleteBill(id) -> Promise<boolean>`
- `store.toggleBillStatus(id) -> Promise<RecurringBill>` (tự gán `actualAmount = expectedAmount` nếu đang `null` khi chuyển sang `paid`)

### Sao lưu & Khôi phục
- `store.exportBackup() -> BackupPayload`
  - Tạo object `BackupPayload` hợp lệ kèm `exportedAt = new Date().toISOString()`.
- `store.importBackup(rawPayload: unknown) -> Promise<{ schedules: number, payroll: number, bills: number }>`
  - Validate nghiêm ngặt toàn bộ envelope và từng bản ghi bằng `validators.js`; nếu có bất kỳ lỗi nào thì ném `Error` chi tiết và **giữ nguyên** dữ liệu cũ.
- `store.resetSampleData() -> Promise<BackupPayload>`
  - Ghi đè bằng dữ liệu mẫu chuẩn KeyVolume từ `seed.js`.

---

## 3. `ModuleRegistry` Contract (`js/modules/registry.js`)

Mỗi phân hệ phải export một đối tượng tuân theo giao diện:

```js
/**
 * @typedef {Object} AppModule
 * @property {string} id           - Mã duy nhất (vd: "dashboard", "schedule", "payroll", "bills")
 * @property {string} label        - Tên hiển thị trên sidebar & tiêu đề trang
 * @property {string} shortLabel   - Nhãn ngắn trên mobile
 * @property {string} description  - Mô tả ngắn dưới tiêu đề trang
 * @property {string} route        - Hash route không kèm dấu # (vd: "dashboard")
 * @property {string} icon         - Tên icon trong js/ui/icons.js
 * @property {number} order        - Thứ tự hiển thị trên sidebar (10, 20, 30, 40...)
 * @property {function(HTMLElement, { store, router, params }): (void | function)} mount
 *   Render nội dung vào container và tùy chọn trả về hàm cleanup() khi rời tab.
 */
```

### Cách thêm phân hệ mới ở tương lai (Ví dụ: *Quản lý học viên*)
1. Tạo `js/modules/students.js` export `studentsModule` đúng cấu trúc `AppModule`.
2. Thêm collection `students` vào `BackupPayload` (tăng `schemaVersion` lên `"1.1.0"`) và thêm CRUD trong `store.js`.
3. Import và thêm `studentsModule` vào mảng `MODULES` trong `js/modules/registry.js`. Sidebar, mobile drawer và hash router `#students` tự động hoạt động mà không sửa các module cũ.

---

## 4. Phase 2 Integration Contract: Google Sheets + Google Apps Script

### Cấu trúc 3 Sheet ánh xạ 1-1
1. **Sheet `Schedules`**: `id | title | category | date | startTime | endTime | assignee | location | notes | status | completedAt | createdAt | updatedAt`
2. **Sheet `Payroll`**: `id | month | employeeCode | employeeName | role | baseSalary | allowance | bonus | deduction | netSalary | status | paidAt | notes | createdAt | updatedAt`
3. **Sheet `Bills`**: `id | name | category | billingMonth | dueDate | recurrence | expectedAmount | actualAmount | status | paidAt | provider | notes | createdAt | updatedAt`

### API Endpoints (Apps Script Web App URL)
- **Đọc toàn bộ (`GET`)**:
  `GET <WEB_APP_URL>?action=loadAll&token=<SECRET_TOKEN>`
  Trả về:
  ```json
  { "ok": true, "payload": { "schemaVersion": "1.0.0", "appName": "...", "exportedAt": "...", "data": { "schedules": [], "payroll": [], "bills": [] } } }
  ```
- **Ghi / đồng bộ collection (`POST`)**:
  Gửi header `Content-Type: text/plain;charset=utf-8` (tránh lỗi CORS preflight `OPTIONS` của Apps Script):
  ```json
  {
    "token": "<SECRET_TOKEN>",
    "action": "saveCollection",
    "collection": "bills",
    "items": []
  }
  ```
  Trả về: `{ "ok": true, "updatedAt": "2026-12-31T09:00:00.000Z" }`.
- **Ghi toàn bộ (`POST`, dùng khi import/migrate từ MVP)**:
  ```json
  {
    "token": "<SECRET_TOKEN>",
    "action": "saveAll",
    "payload": { "schemaVersion": "1.0.0", "data": { "schedules": [], "payroll": [], "bills": [] } }
  }
  ```
- **Xử lý lỗi chuẩn**: `{ "ok": false, "error": "Thông báo lỗi rõ ràng" }`.

### Di trú dữ liệu từ MVP lên Google Sheets
1. Trên MVP hiện tại, bấm **Xuất JSON** để lấy file `keyvolume-dashboard-backup-YYYY-MM-DD.json`.
2. Đổi cấu hình trong `js/config.js`: `STORAGE_ADAPTER = "googleSheets"` và điền `GOOGLE_SHEETS_ENDPOINT` (+ `token` nếu dùng).
3. Mở app và bấm **Nhập JSON** chọn file vừa xuất -> `store.importBackup()` gọi `GoogleSheetsAdapter.saveAll()` đẩy toàn bộ 3 bảng lên Google Sheets nguyên vẹn.
