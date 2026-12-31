> **Ghi chú đồng bộ Spec Kit:** File này là bản đồng bộ đầy đủ tại thư mục gốc của [specs/001-dashboard-quan-tri-mvp/plan.md](./specs/001-dashboard-quan-tri-mvp/plan.md) để thuận tiện duyệt nhanh.

# Implementation Plan: DASHBOARD QUẢN TRỊ — MVP (KeyVolume Group)

**Branch**: `001-dashboard-quan-tri-mvp` | **Date**: `2026-12-31` | **Spec**: [specs/001-dashboard-quan-tri-mvp/spec.md](./specs/001-dashboard-quan-tri-mvp/spec.md)

**Trạng thái**: Draft (Chờ chủ dự án duyệt trước khi bước sang giai đoạn `implement`)

---

## Summary

Xây dựng web app quản trị nội bộ **DASHBOARD QUẢN TRỊ** (KeyVolume Group) chạy tĩnh 100% (Zero-Build) bằng **HTML5 + Tailwind CSS Play CDN + Vanilla JS ES Modules**, tuân thủ hệ thống thiết kế kem ấm KeyVolume (`#FAF5E8`, `#FFFFFF`, `#E5DEC9`, `#1F2421`, `#6B6559`, font **Be Vietnam Pro**).

Phiên bản MVP gồm 4 phân hệ (*Tổng quan*, *Lịch & Công việc*, *Bảng lương nhân viên*, *Hóa đơn & Chi phí định kỳ*) cùng tiện ích *Xuất/Nhập JSON* và *Khôi phục dữ liệu mẫu*. Toàn bộ truy xuất dữ liệu đi qua service layer bất đồng bộ (`js/data/store.js`) và `StorageAdapter` để Giai đoạn 2 có thể chuyển sang **Google Sheets + Google Apps Script** (hoặc **Supabase**) mà không phải viết lại giao diện. Điều hướng sử dụng **Hash Router + Module Registry** để thêm phân hệ mới (*Quản lý học viên*, *Doanh thu/Chi phí*, *Tài sản*) mà không ảnh hưởng phân hệ cũ.

---

## Technical Context

**Language/Version**: HTML5, CSS3 (Custom Properties), JavaScript ES2022 (ES Modules thuần trình duyệt)

**Primary Dependencies**: Tailwind CSS Play CDN, Google Fonts `Be Vietnam Pro` (không cài npm package, không framework JS, không bundler)

**Storage**: `localStorage` qua `LocalStorageAdapter` (`schemaVersion: "1.0.0"`, key `kv_dashboard_data_v1`); sẵn sàng skeleton `GoogleSheetsAdapter` cho Phase 2

**Testing**: Kiểm thử thủ công theo 6 kịch bản đầu-cuối trong [specs/001-dashboard-quan-tri-mvp/quickstart.md](./specs/001-dashboard-quan-tri-mvp/quickstart.md) trên Chrome/Safari ở viewport `1440×900` và `390×844`

**Target Platform**: Trình duyệt hiện đại (Desktop macOS MacBook Pro & Mobile iOS/Android); deploy lên mọi static hosting (GitHub Pages, Cloudflare Pages, Netlify) hoặc chạy local bằng `python3 -m http.server 8080`

**Project Type**: Static Single-Page Web Application (Zero-Build)

**Performance Goals**: Tải trang tức thì, tính toán KPI / `netSalary` / lọc danh sách `< 50ms`, hiệu ứng UI motion `100ms–250ms` (chỉ animate `transform`/`opacity`)

**Constraints**: Không backend/DB/Auth ở MVP; không build toolchain; tôn trọng `prefers-reduced-motion: reduce`; UI không truy cập trực tiếp `localStorage` hay `fetch`; escape HTML chống XSS

**Scale/Scope**: 4 phân hệ MVP, dữ liệu nội bộ vừa & nhỏ (vài trăm đến vài nghìn bản ghi — tối ưu gọn nhẹ cho `localStorage` < 5MB)

---

## Constitution Check

*GATE: Đã kiểm tra trước Phase 0 và xác nhận lại sau Phase 1 design.*

| Nguyên tắc Hiến pháp | Trạng thái | Ghi chú tuân thủ |
|---|---|---|
| I. Static-First & Zero-Build MVP | PASS | Web tĩnh thuần (HTML + Tailwind CDN + Vanilla JS ES Modules), không cần server/bundler, có Export/Import JSON & Reset seed. |
| II. Strict Separation of UI & Data Layer | PASS | UI chỉ gọi `js/data/store.js` (async); mọi lưu trữ nằm trong `js/data/adapters/`. |
| III. Modular, Extensible Architecture | PASS | Menu và Hash Router sinh động từ `js/modules/registry.js`. |
| IV. KeyVolume Design System & Accessible Motion | PASS | Token chuẩn trong `css/tokens.css`, font `Be Vietnam Pro`, `tabular-nums`, motion `100ms–250ms`, `prefers-reduced-motion`, responsive `1440px` & `390px`. |
| V. Simplicity, YAGNI & Forbidden Boundaries | PASS | Không backend, không Auth, không React/Vue/Vite, không thư viện chart/UI nặng. |

---

## Project Structure

### Documentation (this feature)

```text
.specify/memory/
└── constitution.md                         # Hiến pháp dự án (v1.0.0)

specs/001-dashboard-quan-tri-mvp/
├── spec.md                                 # Đặc tả yêu cầu & JSON schema (đồng bộ với SPEC.md)
├── plan.md                                 # Kế hoạch kiến trúc (đồng bộ với PLAN.md)
├── research.md                             # Quyết định kỹ thuật & phân tích phương án
├── data-model.md                           # Mô hình dữ liệu canonical & state transitions
├── quickstart.md                           # Hướng dẫn chạy & 6 kịch bản kiểm thử đầu-cuối
├── contracts/
│   └── store-contract.md                   # Hợp đồng Store, Adapter, Registry & Google Sheets Phase 2
├── checklists/
│   └── requirements.md                     # Checklist chất lượng đặc tả
└── tasks.md                                # Danh sách công việc chi tiết (đồng bộ với TASKS.md)
```

### Source Code (repository root — sẽ tạo ở giai đoạn `implement`)

```text
/
├── index.html                              # Shell ứng dụng, nạp Tailwind CDN, Google Fonts, CSS, js/app.js
├── SPEC.md                                 # Bản đồng bộ spec.md tại gốc để duyệt nhanh
├── PLAN.md                                 # Bản đồng bộ plan.md tại gốc để duyệt nhanh
├── TASKS.md                                # Bản đồng bộ tasks.md tại gốc để duyệt nhanh
├── css/
│   ├── tokens.css                          # Biến CSS màu sắc KeyVolume, font, radius, shadow, motion
│   └── app.css                             # Layout responsive, tabular-nums, animation & reduced-motion
└── js/
    ├── config.js                           # Cấu hình ứng dụng (adapter active, schemaVersion, dueSoonDays)
    ├── app.js                              # Điểm khởi động: init store -> mount layout -> start router
    ├── core/
    │   └── router.js                       # Hash-based router (#dashboard, #schedule, #payroll, #bills)
    ├── data/
    │   ├── store.js                        # Service layer bất đồng bộ, state, subscribe, CRUD & tổng hợp KPI
    │   ├── seed.js                         # Dữ liệu mẫu KeyVolume (có BHXH Cơ sở Hưng Phú, ngày động)
    │   ├── validators.js                   # Kiểm tra hợp lệ từng entity & BackupPayload khi CRUD/Import
    │   └── adapters/
    │       ├── storageAdapter.js           # Hợp đồng interface chung cho mọi adapter lưu trữ
    │       ├── localStorageAdapter.js      # Phase 1: đọc/ghi localStorage (bọc Promise)
    │       └── googleSheetsAdapter.js      # Phase 2 skeleton: chờ điền Apps Script Web App URL
    ├── ui/
    │   ├── layout.js                       # Khung app: sidebar cố định desktop, topbar + drawer mobile
    │   ├── modal.js                        # Modal form & hộp thoại xác nhận xóa/khôi phục dùng chung
    │   ├── toast.js                        # Thông báo nhẹ (success/warning/error) tự ẩn
    │   ├── formatters.js                   # Format VND, ngày vi-VN, escapeHtml(), tính diff ngày
    │   └── icons.js                        # Bộ icon SVG inline tối giản (< 10 icon, không cần thư viện)
    └── modules/
        ├── registry.js                     # Đăng ký danh sách module khai báo (dễ thêm tab mới)
        ├── dashboard.js                    # Phân hệ 1: Tổng quan & 3 thẻ KPI điều hướng nhanh
        ├── schedule.js                     # Phân hệ 2: Lịch & Công việc (CRUD + lọc + hoàn thành 1 chạm)
        ├── payroll.js                      # Phân hệ 3: Bảng lương nhân viên (tự tính + toggle thanh toán)
        └── bills.js                        # Phân hệ 4: Hóa đơn & Chi phí định kỳ (cảnh báo hạn + toggle)
```

**Structure Decision**: Chọn cấu trúc **Single Static Web Project** tách theo 4 tầng rõ rệt: `core/` (routing), `data/` (store + validators + adapters), `ui/` (layout + thành phần dùng chung), `modules/` (4 phân hệ nghiệp vụ). Không tạo thư mục `backend/`, `src/` build hay `node_modules/`.

---

## Architecture: Tách lớp giao diện & lớp dữ liệu

```mermaid
flowchart LR
  UI["js/modules/* (Dashboard, Schedule, Payroll, Bills)"] --> Store["js/data/store.js (Async Service + State + Subscribe)"]
  UI --> SharedUI["js/ui/* (Layout, Modal, Toast, Formatters, Icons)"]
  Router["js/core/router.js"] --> Registry["js/modules/registry.js"]
  Registry --> UI
  Store --> Validators["js/data/validators.js"]
  Store --> Seed["js/data/seed.js"]
  Store --> Interface["js/data/adapters/storageAdapter.js"]
  Interface --> LS["localStorageAdapter.js (Phase 1 Active)"]
  Interface -.-> GS["googleSheetsAdapter.js (Phase 2 Ready)"]
  Interface -.-> SB["supabaseAdapter.js (Optional Phase 2)"]
```

### Quy tắc phụ thuộc (Dependency Rules)
1. `js/modules/*` chỉ import từ `js/data/store.js`, `js/ui/*`, `js/core/router.js`, `js/config.js`. **Cấm** chạm `localStorage` hoặc `fetch`.
2. `js/data/store.js` quản lý state trong bộ nhớ, chuẩn hóa trường dẫn xuất (`netSalary`, `completedAt`, `paidAt`, `updatedAt`), validate dữ liệu qua `validators.js`, gọi adapter bất đồng bộ, sau đó phát sự kiện tới tất cả subscribers.
3. Khi đổi sang Phase 2, chỉ cần cấu hình `js/config.js` để `store.js` dùng `GoogleSheetsAdapter` thay cho `LocalStorageAdapter`.

---

## Extension Roadmap: Mở rộng phân hệ mới & Phase 2 Google Sheets

### 1. Lộ trình nối Google Sheets + Google Apps Script (Phase 2)
1. **Tạo Google Sheet** gồm 3 tab (`Schedules`, `Payroll`, `Bills`) đúng thứ tự cột trong [specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md](./specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md).
2. **Triển khai Google Apps Script Web App** xử lý `doGet` (`loadAll`) và `doPost` (`saveCollection`, `saveAll` với `Content-Type: text/plain;charset=utf-8` để tránh CORS preflight), bảo vệ bằng token cấu hình trong `PropertiesService`.
3. **Hoàn thiện `js/data/adapters/googleSheetsAdapter.js`** theo đúng 4 phương thức của `StorageAdapter` (thêm trạng thái loading nhẹ & toast báo lỗi mạng).
4. **Di trú dữ liệu không mất mát**: Xuất JSON từ bản MVP -> đổi `STORAGE_ADAPTER: "googleSheets"` trong `js/config.js` -> mở ứng dụng và Nhập JSON để đẩy toàn bộ dữ liệu lên Sheet.
5. **Tùy chọn nâng cấp Supabase**: Nếu cần phân quyền nhiều tài khoản hoặc truy vấn lớn, tạo `supabaseAdapter.js` triển khai cùng interface `StorageAdapter`.

### 2. Lộ trình mở rộng thêm phân hệ (Không sửa module cũ)
- *Quản lý học viên* (`js/modules/students.js` -> `#students`)
- *Doanh thu / Chi phí* (`js/modules/finance.js` -> `#finance`)
- *Tài sản thiết bị* (`js/modules/assets.js` -> `#assets`)

Quy trình thêm: tạo file module theo hợp đồng `AppModule` -> đăng ký 1 dòng vào `js/modules/registry.js` -> bổ sung collection trong `store.js` & nâng `schemaVersion`.

---

## Complexity Tracking

Không có vi phạm nào so với Hiến pháp v1.0.0. Hai lớp trừu tượng (`StorageAdapter` và `ModuleRegistry`) đều là yêu cầu tường minh từ chủ dự án để phục vụ mở rộng Google Sheets API và thêm module sau này.
