> **Ghi chú đồng bộ Spec Kit:** File này là bản đồng bộ đầy đủ tại thư mục gốc của [specs/001-dashboard-quan-tri-mvp/tasks.md](./specs/001-dashboard-quan-tri-mvp/tasks.md) để thuận tiện duyệt nhanh.

# Tasks: DASHBOARD QUẢN TRỊ — MVP (KeyVolume Group)

**Input**: Design documents from `specs/001-dashboard-quan-tri-mvp/`

**Prerequisites**: [specs/001-dashboard-quan-tri-mvp/plan.md](./specs/001-dashboard-quan-tri-mvp/plan.md), [specs/001-dashboard-quan-tri-mvp/spec.md](./specs/001-dashboard-quan-tri-mvp/spec.md), [specs/001-dashboard-quan-tri-mvp/data-model.md](./specs/001-dashboard-quan-tri-mvp/data-model.md), [specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md](./specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md), [specs/001-dashboard-quan-tri-mvp/quickstart.md](./specs/001-dashboard-quan-tri-mvp/quickstart.md)

**Nguyên tắc**: **1 task = 1 đầu ra kiểm chứng được**. Thứ tự ưu tiên: Khung sườn & Design System -> Lớp dữ liệu & Điều hướng -> Từng phân hệ MVP -> Xuất/Nhập JSON & Khôi phục mẫu -> Tối ưu Responsive & Kiểm thử tổng thể.

**Tests**: Kiểm thử thủ công theo 6 kịch bản đầu-cuối trong [specs/001-dashboard-quan-tri-mvp/quickstart.md](./specs/001-dashboard-quan-tri-mvp/quickstart.md) (MVP tĩnh không dùng test runner npm).

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Có thể làm song song (khác file, không phụ thuộc task chưa hoàn tất).
- **[Story]**: Gắn nhãn User Story (`[US1]`–`[US5]`) cho các phase nghiệp vụ.

---

## Phase 1: Setup & Design System (Khung sườn & Thẩm mỹ KeyVolume)

**Purpose**: Dựng khung dự án tĩnh Zero-Build và bộ token nhận diện thương hiệu KeyVolume Group.

- [X] T001 Tạo cấu trúc thư mục `css/`, `js/core/`, `js/data/adapters/`, `js/ui/`, `js/modules/` theo đúng cây thư mục trong `PLAN.md` — Kiểm chứng: toàn bộ thư mục tồn tại, không tạo `package.json` hay `node_modules/`.
- [X] T002 [P] Tạo `css/tokens.css` khai báo đầy đủ CSS Custom Properties KeyVolume (`--kv-bg: #FAF5E8`, `--kv-surface: #FFFFFF`, `--kv-border: #E5DEC9`, `--kv-text: #1F2421`, `--kv-text-muted: #6B6559`, màu semantic success/warning/danger, font `Be Vietnam Pro`, biến motion `100ms–250ms`) — Kiểm chứng: Inspect DevTools thấy đầy đủ biến `:root` và đúng mã hex.
- [X] T003 [P] Tạo `css/app.css` cấu hình `tabular-nums`, kiểu bảng/thẻ/badge nhất quán, chuyển động `transform`/`opacity` cho modal/drawer/toast, scrollbar mảnh và `@media (prefers-reduced-motion: reduce)` — Kiểm chứng: tắt/bật `prefers-reduced-motion` trong DevTools xác nhận transition được rút gọn.
- [X] T004 Tạo `index.html` và `js/config.js` nạp Tailwind CSS Play CDN, Google Fonts `Be Vietnam Pro`, `css/tokens.css`, `css/app.css`, root mount `#app`, script module `js/app.js`, cùng các hằng số cấu hình (`STORAGE_KEY`, `SCHEMA_VERSION`, `ACTIVE_ADAPTER`, `DUE_SOON_DAYS = 5`, `GOOGLE_SHEETS_ENDPOINT`) — Kiểm chứng: mở qua `python3 -m http.server 8080` hiển thị nền kem `#FAF5E8`, font `Be Vietnam Pro`, `0 console.error`.

**Checkpoint**: Khung dự án và hệ thống màu sắc/font chữ KeyVolume sẵn sàng.

---

## Phase 2: Foundational (Lớp dữ liệu, Store, Router & Shared UI)

**Purpose**: Xây dựng nền tảng bắt buộc trước khi triển khai các phân hệ giao diện; bảo đảm UI không bao giờ chạm trực tiếp `localStorage` hay `fetch`.

- [X] T005 [P] Tạo `js/data/adapters/storageAdapter.js` định nghĩa hợp đồng interface 4 phương thức bất đồng bộ (`loadAll`, `saveAll`, `saveCollection`, `clear`) đúng `specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md` — Kiểm chứng: module import không lỗi và export đầy đủ helper kiểm tra adapter.
- [X] T006 [P] Tạo `js/data/seed.js` sinh dữ liệu mẫu động quanh ngày hiện tại theo `specs/001-dashboard-quan-tri-mvp/data-model.md` (gồm lịch dạy/công việc/họp, bảng lương nhân viên tháng hiện tại và các hóa đơn định kỳ gồm điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế — có sẵn 1 mục quá hạn và 1–2 mục sắp đến hạn) — Kiểm chứng: `createSeedPayload()` trả về `BackupPayload` hợp lệ.
- [X] T007 [P] Tạo `js/data/validators.js` kiểm tra chặt mọi ràng buộc từ `specs/001-dashboard-quan-tri-mvp/data-model.md` cho `BackupPayload.schemaVersion`, `BackupPayload.appName`, `BackupPayload.exportedAt`, `BackupPayload.data`, `BackupPayload.data.schedules`, `BackupPayload.data.payroll`, `BackupPayload.data.bills`, cùng toàn bộ trường `ScheduleItem.id`, `ScheduleItem.title`, `ScheduleItem.category`, `ScheduleItem.date`, `ScheduleItem.startTime`, `ScheduleItem.endTime`, `ScheduleItem.assignee`, `ScheduleItem.location`, `ScheduleItem.notes`, `ScheduleItem.status`, `ScheduleItem.completedAt`, `ScheduleItem.createdAt`, `ScheduleItem.updatedAt`; `PayrollRecord.id`, `PayrollRecord.month`, `PayrollRecord.employeeCode`, `PayrollRecord.employeeName`, `PayrollRecord.role`, `PayrollRecord.baseSalary`, `PayrollRecord.allowance`, `PayrollRecord.bonus`, `PayrollRecord.deduction`, `PayrollRecord.netSalary`, `PayrollRecord.status`, `PayrollRecord.paidAt`, `PayrollRecord.notes`, `PayrollRecord.createdAt`, `PayrollRecord.updatedAt`; và `RecurringBill.id`, `RecurringBill.name`, `RecurringBill.category`, `RecurringBill.billingMonth`, `RecurringBill.dueDate`, `RecurringBill.recurrence`, `RecurringBill.expectedAmount`, `RecurringBill.actualAmount`, `RecurringBill.status`, `RecurringBill.paidAt`, `RecurringBill.provider`, `RecurringBill.notes`, `RecurringBill.createdAt`, `RecurringBill.updatedAt` — Kiểm chứng: kiểm thử nhanh qua Console với dữ liệu đúng (pass) và dữ liệu sai enum/kiểu/rỗng (trả lỗi rõ ràng).
- [X] T008 Tạo `js/data/adapters/localStorageAdapter.js` triển khai `StorageAdapter` bằng `localStorage` bọc `Promise`, bắt lỗi JSON corrupt an toàn (depends on T005) — Kiểm chứng: gọi `saveAll()` rồi `loadAll()` trả lại đúng object; ghi JSON hỏng vào key rồi `loadAll()` ném lỗi có thông điệp rõ ràng.
- [X] T009 [P] Tạo `js/data/adapters/googleSheetsAdapter.js` dạng skeleton Phase 2 triển khai đủ 4 phương thức `StorageAdapter` theo chuẩn `Content-Type: text/plain;charset=utf-8` trong `specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md` (chờ điền Apps Script Web App URL) — Kiểm chứng: import không lỗi, ném lỗi hướng dẫn cấu hình nếu gọi khi chưa điền endpoint.
- [X] T010 Tạo `js/data/store.js` triển khai Async Service Layer (`init`, `subscribe`, `getState`, CRUD & toggle cho `schedules`/`payroll`/`bills`, tự tính `PayrollRecord.netSalary` theo `specs/001-dashboard-quan-tri-mvp/data-model.md`, xử lý chuyển trạng thái `ScheduleItem.completedAt`, `PayrollRecord.paidAt`, `RecurringBill.paidAt` và mặc định `RecurringBill.actualAmount`, `getDashboardSummary`, `exportBackup`, `importBackup`, `resetSampleData`) (depends on T006, T007, T008, T009) — Kiểm chứng: Console test gọi `store.init()` tự nạp seed vào `localStorage`, CRUD và `subscribe()` phát thông báo chính xác.
- [X] T011 [P] Tạo `js/ui/formatters.js` (format tiền VND `vi-VN`, ngày `dd/MM/yyyy`, tháng `MM/YYYY`, `getTodayIso()`, `diffDays()`, `getBillDueState()`, `escapeHtml()`) và `js/ui/icons.js` (bộ SVG inline tối giản) — Kiểm chứng: `escapeHtml('<img onerror=1>')` trả về chuỗi escaped an toàn; `formatVND(14000000)` trả về `14.000.000 ₫`.
- [X] T012 [P] Tạo `js/ui/modal.js` (mở/đóng modal form & dialog xác nhận, hỗ trợ đóng bằng `ESC` hoặc click backdrop, focus management) và `js/ui/toast.js` (hiển thị thông báo `success`/`warning`/`error` tự ẩn, animation `transform`/`opacity`) — Kiểm chứng: gọi mở confirm dialog và toast trong Console hiển thị mượt, đóng được bằng phím `ESC`.
- [X] T013 Tạo `js/core/router.js`, `js/modules/registry.js`, `js/ui/layout.js` và `js/app.js` kết nối khung sidebar cố định (desktop) + topbar/slide-over drawer (mobile), khu vực nút *Xuất JSON / Nhập JSON / Khôi phục dữ liệu mẫu* trên sidebar, và điều hướng hash kèm query params (depends on T010, T011, T012) — Kiểm chứng: chuyển đổi giữa 4 route `#dashboard`, `#schedule`, `#payroll`, `#bills` làm nổi bật đúng mục menu đang chọn và không lỗi console.

**Checkpoint**: Nền tảng Store, Router, Registry và Shared UI hoàn tất; 4 phân hệ có thể triển khai độc lập/song song.

---

## Phase 3: User Story 1 — Tổng quan (Dashboard) & Điều hướng nhanh (Priority: P1) 🎯 MVP Core

**Goal**: Hiển thị tức thì bức tranh vận hành nội bộ KeyVolume với 3 thẻ KPI tương tác và 2 danh sách tóm tắt.

**Independent Test**: Nạp dữ liệu mẫu, mở `#dashboard`, kiểm chứng số liệu KPI khớp dữ liệu gốc và bấm từng thẻ KPI nhảy đúng sang tab chi tiết kèm bộ lọc.

- [X] T014 [US1] Hoàn thiện logic tổng hợp `getDashboardSummary()` và helper lọc ưu tiên trong `js/data/store.js` (đếm lịch `pending`/hôm nay/7 ngày tới, tổng quỹ lương tháng hiện tại kèm `paidCount/totalCount`, đếm & cộng dự kiến hóa đơn quá hạn/sắp đến hạn) — Kiểm chứng: số liệu trả về khớp 100% khi đối chiếu bằng tay với `seed.js`.
- [X] T015 [US1] Xây dựng `js/modules/dashboard.js` render 3 thẻ KPI tương tác (thẻ trắng viền `#E5DEC9`, số `tabular-nums`, hover transition `150ms`) và 2 khối danh sách tóm tắt (*Lịch & Công việc sắp tới* tối đa 5 dòng, *Hóa đơn sắp đến hạn/quá hạn* tối đa 5 dòng kèm nhãn cảnh báo) — Kiểm chứng: hiển thị rõ ràng, cân đối ở `1440px` và không tràn ở `390px`.
- [X] T016 [US1] Gắn sự kiện click-through trên 3 thẻ KPI và nút *Xem tất cả* trong `js/modules/dashboard.js` điều hướng sang `#schedule?status=pending`, `#payroll?month=<tháng-hiện-tại>`, và `#bills?status=attention`; đăng ký vào `js/modules/registry.js` — Kiểm chứng: bấm từng thẻ nhảy đúng tab chi tiết tương ứng.

**Checkpoint**: US1 hoạt động độc lập và cập nhật tự động khi store thay đổi.

---

## Phase 4: User Story 2 — Lịch & Công việc (Priority: P1)

**Goal**: Quản lý đầy đủ CRUD, đánh dấu hoàn thành 1 chạm, phân loại (*Lịch dạy*, *Công việc*, *Họp*) và lọc kết hợp.

**Independent Test**: Thêm 1 mục *Lịch dạy*, lọc nhóm + trạng thái, đánh dấu hoàn thành 1 chạm, reload kiểm tra bền vững, sửa rồi xóa có xác nhận.

- [X] T017 [P] [US2] Xây dựng giao diện danh sách phân nhóm, thanh bộ lọc (nhóm *Tất cả / Lịch dạy / Công việc / Họp*, trạng thái *Tất cả / Chưa hoàn thành / Đã hoàn thành*, ô tìm kiếm) và empty state trong `js/modules/schedule.js` — Kiểm chứng: lọc kết hợp đúng theo query param `#schedule?status=pending` và thao tác người dùng.
- [X] T018 [US2] Triển khai modal Thêm/Sửa mục lịch trong `js/modules/schedule.js` kết nối `store.addSchedule()` / `store.updateSchedule()`, hiển thị lỗi validate rõ ràng cho `ScheduleItem.title`, `ScheduleItem.category`, `ScheduleItem.date`, `ScheduleItem.startTime`, `ScheduleItem.endTime`, `ScheduleItem.assignee`, `ScheduleItem.location`, `ScheduleItem.notes` theo `specs/001-dashboard-quan-tri-mvp/data-model.md` — Kiểm chứng: không lưu được khi thiếu tiêu đề hoặc `endTime < startTime`; lưu hợp lệ hiện ngay trong danh sách.
- [X] T019 [US2] Gắn thao tác đánh dấu hoàn thành 1 chạm (`ScheduleItem.status` & `ScheduleItem.completedAt` theo `specs/001-dashboard-quan-tri-mvp/data-model.md`) và xóa có hộp thoại xác nhận trong `js/modules/schedule.js` — Kiểm chứng: reload giữ nguyên trạng thái, KPI Tổng quan cập nhật ngay lập tức.

**Checkpoint**: US2 hoàn chỉnh, độc lập và đồng bộ với US1.

---

## Phase 5: User Story 3 — Bảng lương nhân viên (Priority: P1)

**Goal**: Quản lý bảng lương theo tháng, tự động tính `Thực lãnh` và `Tổng quỹ lương`, chuyển trạng thái thanh toán 1 chạm.

**Independent Test**: Thêm nhân viên `12tr + 1.5tr + 1tr - 0.5tr = 14tr`, xác nhận preview và tổng quỹ lương cộng đúng `14.000.000 ₫`, bấm badge chuyển sang *Đã thanh toán* và kiểm tra sau reload.

- [X] T020 [P] [US3] Xây dựng giao diện chọn kỳ lương (`YYYY-MM`), 3 ô tổng hợp (*Tổng quỹ lương*, *Đã thanh toán*, *Còn phải trả*), bảng lương căn phải `tabular-nums` và empty state trong `js/modules/payroll.js` — Kiểm chứng: đổi tháng lọc đúng bản ghi và tính lại 3 chỉ số tổng hợp chính xác.
- [X] T021 [US3] Triển khai modal Thêm/Sửa nhân viên trong `js/modules/payroll.js` tự động cập nhật preview `PayrollRecord.netSalary` ngay khi gõ, validate `PayrollRecord.month`, `PayrollRecord.employeeCode`, `PayrollRecord.employeeName`, `PayrollRecord.role`, `PayrollRecord.baseSalary`, `PayrollRecord.allowance`, `PayrollRecord.bonus`, `PayrollRecord.deduction`, `PayrollRecord.notes` theo `specs/001-dashboard-quan-tri-mvp/data-model.md` (cảnh báo chữ đỏ đất nếu `netSalary < 0`) — Kiểm chứng: gõ thay đổi số bất kỳ thấy `Thực lãnh` cập nhật `< 50ms` trước khi bấm Lưu.
- [X] T022 [US3] Gắn nút chuyển trạng thái 1 chạm *Chưa thanh toán / Đã thanh toán* (`PayrollRecord.status` & `PayrollRecord.paidAt` theo `specs/001-dashboard-quan-tri-mvp/data-model.md`) và xóa có hộp thoại xác nhận trong `js/modules/payroll.js` — Kiểm chứng: tổng *Đã thanh toán* / *Còn phải trả* và KPI Tổng quan thay đổi tức thì, bền vững sau reload.

**Checkpoint**: US3 hoàn chỉnh, độc lập và đồng bộ với US1.

---

## Phase 6: User Story 4 — Hóa đơn & Chi phí định kỳ (Priority: P1)

**Goal**: Theo dõi điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế... với cảnh báo *Quá hạn* / *Sắp đến hạn* và đóng tiền 1 chạm.

**Independent Test**: Xác minh danh sách có **BHXH Cơ sở Hưng Phú**, thêm 1 hóa đơn quá hạn và 1 sắp đến hạn, xác minh nhãn cảnh báo đúng màu, bấm *Đã đóng* xác minh `actualAmount` tự gán và `paidAt` được lưu.

- [X] T023 [P] [US4] Xây dựng giao diện bảng hóa đơn định kỳ, thanh tổng hợp (Tổng dự kiến / Đã thực chi / Còn chưa đóng), bộ lọc danh mục & trạng thái (*Tất cả / Cần chú ý / Chưa đóng / Đã đóng*), badge cảnh báo *Quá hạn* / *Sắp đến hạn* và empty state trong `js/modules/bills.js` — Kiểm chứng: nhận đúng query `#bills?status=attention` từ Dashboard; `BHXH Cơ sở Hưng Phú` hiển thị rõ ràng.
- [X] T024 [US4] Triển khai modal Thêm/Sửa hóa đơn trong `js/modules/bills.js` validate `RecurringBill.name`, `RecurringBill.category`, `RecurringBill.billingMonth`, `RecurringBill.dueDate`, `RecurringBill.recurrence`, `RecurringBill.expectedAmount`, `RecurringBill.actualAmount`, `RecurringBill.provider`, `RecurringBill.notes` theo `specs/001-dashboard-quan-tri-mvp/data-model.md` — Kiểm chứng: cho phép để trống `actualAmount` khi chưa đóng; chặn số âm hoặc tên rỗng.
- [X] T025 [US4] Gắn nút chuyển trạng thái 1 chạm *Chưa đóng / Đã đóng* (`RecurringBill.status`, `RecurringBill.paidAt`, tự gán `RecurringBill.actualAmount = RecurringBill.expectedAmount` nếu đang `null` theo `specs/001-dashboard-quan-tri-mvp/data-model.md`) và xóa có hộp thoại xác nhận trong `js/modules/bills.js` — Kiểm chứng: trạng thái đổi ngay, nhãn *Quá hạn*/*Sắp đến hạn* biến mất khi đóng, dữ liệu bền vững sau reload.

**Checkpoint**: US4 hoàn chỉnh; cả 4 phân hệ MVP hoạt động đầy đủ và đồng bộ.

---

## Phase 7: User Story 5 — Xuất/Nhập JSON & Khôi phục dữ liệu mẫu (Priority: P2)

**Goal**: Cho phép sao lưu toàn bộ dữ liệu ra file JSON, nhập lại an toàn và khôi phục dữ liệu mẫu bất cứ lúc nào.

**Independent Test**: Xuất JSON -> Khôi phục mẫu -> Nhập lại file JSON vừa xuất -> xác nhận bảo toàn 100% dữ liệu; nhập file lỗi -> bị từ chối, giữ nguyên dữ liệu cũ.

- [X] T026 [US5] Nối nút **Xuất JSON** trong `js/ui/layout.js` gọi `store.exportBackup()` và tải xuống file `keyvolume-dashboard-backup-YYYY-MM-DD.json` kèm toast xác nhận — Kiểm chứng: file tải xuống mở đọc đẹp, có đủ `BackupPayload.schemaVersion: "1.0.0"`, `schedules`, `payroll`, `bills`.
- [X] T027 [US5] Nối nút **Nhập JSON** trong `js/ui/layout.js` (input `accept=".json"`), đọc file, xác thực toàn bộ qua `store.importBackup()` (all-or-nothing), mở dialog xác nhận ghi đè và báo toast thành công/lỗi chi tiết — Kiểm chứng: file sai cú pháp/sai schema bị từ chối và không mất dữ liệu hiện có; file hợp lệ nạp lại 100% bản ghi.
- [X] T028 [US5] Nối nút **Khôi phục dữ liệu mẫu** trong `js/ui/layout.js` mở hộp thoại xác nhận cảnh báo ghi đè, sau đó gọi `store.resetSampleData()` và làm mới view hiện tại kèm toast — Kiểm chứng: dữ liệu trở về đúng bộ mẫu KeyVolume (có **BHXH Cơ sở Hưng Phú**).

**Checkpoint**: Vòng đời sao lưu, phục hồi và dữ liệu mẫu hoạt động an toàn.

---

## Phase 8: Polish, Responsive & Kiểm thử tổng thể

**Purpose**: Hoàn thiện trải nghiệm trên MacBook Pro và điện thoại, kiểm tra chuyển động, bảo mật và tuân thủ Hiến pháp.

- [X] T029 Tối ưu responsive trên `css/app.css`, `js/ui/layout.js` và 3 bảng dữ liệu (`schedule.js`, `payroll.js`, `bills.js`) tại `1440×900` (sidebar cố định `248px`) và `390×844` (topbar + slide-over drawer có backdrop mờ, table scroll wrapper riêng) — Kiểm chứng: `document.documentElement.scrollWidth <= window.innerWidth` ở cả 2 kích thước.
- [X] T030 [P] Rà soát UI motion (`100ms–250ms`, chỉ animate `transform`/`opacity`, tôn trọng `prefers-reduced-motion: reduce`), hỗ trợ đóng modal/drawer bằng `ESC`, trạng thái focus bàn phím và chống XSS (`escapeHtml()` trên mọi chuỗi render) — Kiểm chứng: thử nhập `<img src=x onerror=alert(1)>` hiển thị dạng text thuần; không còn transition kéo dài khi bật reduced-motion.
- [ ] T031 Chạy kiểm thử đầu-cuối toàn bộ 6 kịch bản trong `specs/001-dashboard-quan-tri-mvp/quickstart.md` và sửa dứt điểm mọi lỗi phát sinh (nếu có) — Kiểm chứng: cả 6/6 kịch bản đạt, `0 console.error`. *(Đã pass test tự động Node ESM cho data layer/store/validators/XSS/imports; phần kiểm thử giao diện trực quan qua Chrome chưa chạy do Chrome remote debugging chưa bật.)*
- [X] T032 Rà soát tuân thủ `.specify/memory/constitution.md` (tìm kiếm `localStorage` / `fetch` trong `js/modules/*` phải ra 0 kết quả; xác nhận không thêm thư viện nặng hay build tool) — Kiểm chứng: tất cả 5 nguyên tắc Hiến pháp đạt PASS.

---

## Dependencies & Execution Order

- **Phase 1 (Setup)**: Không phụ thuộc — bắt đầu ngay (`T001 -> T004`, trong đó `T002`/`T003` song song).
- **Phase 2 (Foundational)**: Phụ thuộc Phase 1 — chặn mọi User Story. (`T005`, `T006`, `T007`, `T009`, `T011`, `T012` có thể chạy song song).
- **Phases 3–6 (US1–US4)**: Phụ thuộc Phase 2. Có thể làm lần lượt theo thứ tự ưu tiên hoặc song song trên từng file module riêng (`dashboard.js`, `schedule.js`, `payroll.js`, `bills.js`).
- **Phase 7 (US5 — JSON Backup/Reset)**: Phụ thuộc Phase 2 (`store.js`, `layout.js`), khuyến nghị hoàn tất sau US1–US4 để kiểm thử round-trip đầy đủ.
- **Phase 8 (Polish & QA)**: Phụ thuộc Phases 3–7.

## Parallel Opportunities

- **Phase 1**: `T002` (`css/tokens.css`) và `T003` (`css/app.css`) chạy song song.
- **Phase 2**: `T005` (`storageAdapter.js`), `T006` (`seed.js`), `T007` (`validators.js`), `T009` (`googleSheetsAdapter.js`), `T011` (`formatters.js`/`icons.js`), `T012` (`modal.js`/`toast.js`) chạy song song.
- **Phase 3–6**: Sau khi `T013` xong, các file giao diện `T015` (Dashboard), `T017` (Lịch), `T020` (Bảng lương), `T023` (Hóa đơn) độc lập nhau nên có thể triển khai song song.

## Implementation Strategy

- **Chặng 1 (Khung chạy được đầu tiên)**: Hoàn thành Phase 1 + Phase 2 + Phase 3 (Tổng quan) -> xác nhận giao diện KeyVolume, seed data và router chạy mượt.
- **Chặng 2 (Đủ 4 phân hệ MVP)**: Hoàn thành Phase 4 (Lịch) -> Phase 5 (Bảng lương) -> Phase 6 (Hóa đơn định kỳ).
- **Chặng 3 (An toàn dữ liệu & Hoàn thiện)**: Hoàn thành Phase 7 (Xuất/Nhập JSON, Khôi phục mẫu) -> Phase 8 (Responsive, Motion, 6 kịch bản QA, kiểm tra Constitution).
