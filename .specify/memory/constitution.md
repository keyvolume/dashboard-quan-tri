<!--
Sync Impact Report
- Version change: template (unversioned) -> 1.0.0
- Ratified / Last Amended: 2026-12-31
- Modified principles: Replaced template placeholders with 5 KeyVolume governance principles
  1. I. Static-First & Zero-Build MVP
  2. II. Strict Separation of UI & Data Layer
  3. III. Modular, Extensible Architecture
  4. IV. KeyVolume Design System & Accessible Motion
  5. V. Simplicity, YAGNI & Explicit Forbidden Boundaries
- Added sections: Design System & Technical Constraints; Development Workflow & Quality Gates; Governance
- Removed sections: None (all template sections replaced with concrete content)
- Follow-up TODOs: None
-->

# DASHBOARD QUẢN TRỊ (KeyVolume Group) Constitution

## Core Principles

### I. Static-First & Zero-Build MVP
- Ứng dụng MVP **MUST** chạy ở dạng web tĩnh thuần (HTML5 + Tailwind CSS + Vanilla JS ES Modules), không yêu cầu server backend hay build toolchain (bundler, transpiler, package install bắt buộc để chạy).
- Dữ liệu MVP **MUST** được lưu cục bộ bằng `localStorage` để sử dụng ngay, kèm khả năng *Khôi phục dữ liệu mẫu* và *Xuất/Nhập file JSON* nhằm sao lưu, di chuyển và phục hồi an toàn.
- **Lý do**: Giảm tối đa chi phí triển khai và rào cản vận hành nội bộ tại KeyVolume Group; có thể mở nhanh qua static server nội bộ hoặc host tĩnh (GitHub Pages, Cloudflare Pages, Netlify) mà không phụ thuộc hạ tầng phức tạp.

### II. Strict Separation of UI & Data Layer
- Các module giao diện (`js/modules/*`, `js/ui/*`) **MUST NOT** gọi trực tiếp `localStorage`, `sessionStorage` hoặc `fetch`.
- Mọi thao tác đọc, ghi, tìm kiếm, tính toán tổng hợp và sao lưu dữ liệu **MUST** đi qua service layer bất đồng bộ (`js/data/store.js`) sử dụng Storage Adapter pattern (`js/data/adapters/storageAdapter.js`).
- Phase 1 (MVP) triển khai `LocalStorageAdapter`; Phase 2 **MUST** có thể hoán đổi sang `GoogleSheetsAdapter` (Google Sheets + Google Apps Script) hoặc `SupabaseAdapter` bằng cách thay cấu hình adapter mà không phải viết lại giao diện.
- **Lý do**: Bảo toàn toàn bộ công sức UI/UX khi nâng cấp từ lưu trữ cục bộ lên đồng bộ đám mây nhiều người dùng.

### III. Modular, Extensible Architecture
- Menu điều hướng, tiêu đề trang và bộ định tuyến hash **MUST** được đăng ký khai báo qua module registry trung tâm (`js/modules/registry.js`).
- Mỗi phân hệ nghiệp vụ (`dashboard`, `schedule`, `payroll`, `bills`) **MUST** đóng gói trong file riêng dưới `js/modules/`, chỉ giao tiếp với `store` và các shared UI helpers.
- Việc bổ sung phân hệ tương lai (*Quản lý học viên*, *Doanh thu/Chi phí*, *Tài sản*) **MUST** thực hiện được bằng cách tạo module mới và thêm một bản ghi vào registry, không phá vỡ hoặc sửa đổi logic cốt lõi của các phân hệ hiện hữu.
- **Lý do**: Đảm bảo DASHBOARD QUẢN TRỊ phát triển bền vững theo nhu cầu mở rộng của KeyVolume Group.

### IV. KeyVolume Design System & Accessible Motion
- Mọi màn hình và thành phần giao diện **MUST** tuân thủ hệ thống thiết kế KeyVolume: nền kem ấm `#FAF5E8`, bề mặt thẻ trắng `#FFFFFF`, viền mảnh `#E5DEC9`, chữ chính tương phản cao `#1F2421`, chữ phụ `#6B6559`, font **Be Vietnam Pro**.
- Mọi số liệu tài chính, số tiền và ngày tháng trong bảng hoặc thẻ KPI **MUST** dùng `font-variant-numeric: tabular-nums` và định dạng chuẩn tiếng Việt (`vi-VN`, đơn vị `₫`).
- Chuyển động giao diện **MUST** tối giản (`100ms–250ms`), chỉ animate `transform` và `opacity`, tránh animation gây mất tập trung và **MUST** tôn trọng `@media (prefers-reduced-motion: reduce)`.
- Giao diện **MUST** hoạt động mượt trên cả màn hình rộng (MacBook Pro `>= 1024px`, sidebar cố định) và điện thoại (`< 1024px`, topbar + menu trượt slide-over).
- **Lý do**: Tạo trải nghiệm quản trị nội bộ rõ ràng, ấm áp, dễ đọc lâu dài và tiếp cận tốt trên mọi thiết bị.

### V. Simplicity, YAGNI & Explicit Forbidden Boundaries
- Phạm vi MVP **MUST** chỉ gồm đúng 4 phân hệ được yêu cầu: *Tổng quan*, *Lịch & Công việc*, *Bảng lương nhân viên*, *Hóa đơn & Chi phí định kỳ*, cùng tiện ích *Sao lưu/Khôi phục JSON*.
- Nghiêm cấm ở Phase 1: dựng backend/API server riêng, database server (PostgreSQL/MySQL/MongoDB), xác thực người dùng/phân quyền (Auth/RBAC), framework frontend nặng (React, Vue, Angular, Next.js, Nuxt), bundler/compiler (Webpack, Vite, Parcel, Babel, TypeScript build), hoặc thư viện UI/chart/icon cồng kềnh (Bootstrap, jQuery, Chart.js, Moment.js, FontAwesome full bundle).
- Mọi phức tạp kiến trúc mới ngoài Adapter & Registry đã duyệt **MUST** được giải trình rõ ràng bằng văn bản trước khi triển khai.
- **Lý do**: Giữ ứng dụng nhẹ, dễ hiểu, dễ bảo trì và triển khai nhanh đúng trọng tâm nghiệp vụ.

## Design System & Technical Constraints

### Bộ Token màu KeyVolume (Canonical)
| Token CSS | Giá trị | Mục đích sử dụng |
|---|---|---|
| `--kv-bg` | `#FAF5E8` | Nền tổng thể ứng dụng (kem ấm) |
| `--kv-surface` | `#FFFFFF` | Nền thẻ KPI, bảng, modal, sidebar |
| `--kv-surface-muted` | `#F3EDE0` | Nền hover nhẹ, header bảng, input phụ |
| `--kv-border` | `#E5DEC9` | Viền mảnh thẻ, bảng, ngăn cách section |
| `--kv-text` | `#1F2421` | Chữ chính tương phản cao (tỉ lệ tương phản > 13:1 trên `#FFFFFF`) |
| `--kv-text-muted` | `#6B6559` | Chữ phụ, nhãn, chú thích, placeholder |
| `--kv-accent` | `#2F5D50` | Màu nhấn chính (xanh rêu trầm hài hòa nền kem) |
| `--kv-accent-soft` | `#E7EFEA` | Nền badge / mục menu đang chọn |
| `--kv-success` | `#2E6F40` | Hoàn thành / Đã thanh toán / Đã đóng |
| `--kv-success-bg` | `#E6F2E9` | Nền badge trạng thái thành công |
| `--kv-warning` | `#9A6700` | Sắp đến hạn (≤ 5 ngày) / Chờ xử lý |
| `--kv-warning-bg` | `#FDF3DC` | Nền badge trạng thái cảnh báo |
| `--kv-danger` | `#A63A32` | Quá hạn / Lỗi validate / Hành động xóa |
| `--kv-danger-bg` | `#FBEAE8` | Nền badge quá hạn / cảnh báo lỗi |

### Quy chuẩn Kỹ thuật & Bảo mật Frontend
- **Typography**: Google Fonts `Be Vietnam Pro` (weights `400`, `500`, `600`, `700`), fallback hệ thống `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- **Responsive Breakpoints**:
  - Desktop (`>= 1024px`, ưu tiên MacBook Pro `1440px`): Sidebar cố định bên trái `248px`, vùng nội dung co giãn thoải mái (`max-w-[1280px]`).
  - Mobile (`< 1024px`, kiểm chuẩn tại `390px`): Topbar cố định có nút menu; sidebar chuyển thành slide-over drawer có backdrop mờ; bảng dài cuộn ngang trong wrapper riêng hoặc xếp thẻ gọn, không gây tràn ngang toàn trang.
- **Định dạng dữ liệu**: Tiền tệ `vi-VN` (ví dụ `12.500.000 ₫`); ngày hiển thị `dd/MM/yyyy`; ngày lưu trữ ISO `YYYY-MM-DD`; kỳ lương `YYYY-MM`.
- **An toàn XSS**: Mọi chuỗi do người dùng nhập khi render qua HTML template **MUST** đi qua hàm `escapeHtml()` để ngăn chặn chèn mã độc qua tên, địa điểm hoặc ghi chú (bao gồm cả dữ liệu nhập từ file JSON).
- **Chuyển động (UI Motion)**: Thời lượng `100ms–250ms`, easing `cubic-bezier(0.22, 1, 0.36, 1)`, chỉ dùng `transform` và `opacity`; tắt hoàn toàn chuyển động không thiết yếu khi `@media (prefers-reduced-motion: reduce)`.

## Development Workflow & Quality Gates

1. **Quy trình Spec Kit bắt buộc**: `constitution` -> `specify` -> `plan` -> `tasks` -> **Duyệt của chủ dự án** -> `implement`. Không viết mã nguồn ứng dụng trước khi đặc tả, kế hoạch và danh sách task được phê duyệt.
2. **Cổng kiểm chất lượng (Quality Gates)** cho mỗi giai đoạn triển khai:
   - Không có lỗi runtime hoặc cảnh báo nghiêm trọng trong Browser Console (`0 console.error`).
   - Dữ liệu bền vững sau khi tải lại trang (`F5` / reload).
   - Xác minh hiển thị chuẩn ở cả viewport Desktop (`1440px`) và Mobile (`390px`), không tràn ngang toàn trang.
   - Kiểm chứng vòng đời dữ liệu *Xuất JSON -> Khôi phục dữ liệu mẫu -> Nhập JSON* bảo toàn 100% số lượng bản ghi và giá trị trường.
   - Kiểm chứng chế độ `prefers-reduced-motion: reduce` hoạt động đúng (không còn transition/animation giật).
   - Rà soát mọi module UI đảm bảo không gọi trực tiếp `localStorage` hoặc `fetch`.

## Governance

- **Hiệu lực**: Hiến pháp này có hiệu lực cao nhất trong dự án DASHBOARD QUẢN TRỊ, đứng trên mọi thói quen cá nhân hoặc tài liệu phụ khác.
- **Quy trình sửa đổi**: Mọi thay đổi đối với nguyên tắc, bộ token thiết kế hoặc ranh giới kỹ thuật **MUST** được cập nhật trực tiếp vào `.specify/memory/constitution.md`, ghi rõ lý do và tác động lên `SPEC.md`, `PLAN.md`, `TASKS.md`, và được chủ dự án phê duyệt.
- **Quy tắc đánh số phiên bản (SemVer)**:
  - `MAJOR`: Xóa hoặc thay đổi không tương thích ngược nguyên tắc cốt lõi / ranh giới kiến trúc.
  - `MINOR`: Thêm nguyên tắc mới, thêm phân hệ chính thức hoặc mở rộng đáng kể tiêu chuẩn.
  - `PATCH`: Hiệu chỉnh câu chữ, làm rõ chi tiết, sửa lỗi chính tả không đổi ngữ nghĩa.
- **Kiểm tra tuân thủ**: Mọi tài liệu thiết kế (`plan.md`), danh sách công việc (`tasks.md`) và nghiệm thu tính năng **MUST** đối chiếu với 5 nguyên tắc cốt lõi trước khi hoàn tất.

**Version**: 1.0.0 | **Ratified**: 2026-12-31 | **Last Amended**: 2026-12-31
