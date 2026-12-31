# Research & Architectural Decisions: DASHBOARD QUẢN TRỊ — MVP

**Feature**: `001-dashboard-quan-tri-mvp` | **Date**: `2026-12-31`

Tài liệu này ghi nhận các quyết định kỹ thuật chính cho phiên bản MVP và phương án đã cân nhắc, nhằm đảm bảo tuân thủ `.specify/memory/constitution.md` v1.0.0.

---

## 1. Lựa chọn tầng JavaScript giao diện
- **Decision**: Sử dụng **Vanilla JS (ES Modules)** thuần, không dùng framework hoặc thư viện reactive.
- **Rationale**:
  - Zero-build, zero-dependency, đọc/sửa/debug trực tiếp trên trình duyệt.
  - Không bị vướng chính sách bảo mật `unsafe-eval` của CSP (khác với Alpine.js khi parse biểu thức `x-data`/`x-on`).
  - Tách module rõ ràng (`js/data/*`, `js/ui/*`, `js/modules/*`) giúp kiểm soát tuyệt đối ranh giới không cho UI chạm vào `localStorage`.
  - Quy mô MVP 4 phân hệ hoàn toàn nhẹ nhàng với DOM template rendering + event delegation + `escapeHtml()`.
- **Alternatives considered**:
  - *Alpine.js*: Gọn cho prototype nhỏ, nhưng yêu cầu CDN runtime và biểu thức trong HTML khó kiểm soát XSS/module boundary khi mở rộng nhiều phân hệ.
  - *React/Vue + Vite*: Vi phạm Nguyên tắc I và V (thêm build toolchain, `node_modules` nặng không cần thiết cho MVP).

## 2. Lựa chọn CSS Framework & Token Design System
- **Decision**: Kết hợp **Tailwind CSS Play CDN** (chỉ cho layout/spacing/utility) với **`css/tokens.css`** (CSS Custom Properties KeyVolume) và **`css/app.css`** (motion, `tabular-nums`, `prefers-reduced-motion`, custom scrollbar, responsive helper).
- **Rationale**:
  - Không cần cài Node/npm hay build step trong MVP.
  - Tập trung 100% mã màu KeyVolume (`#FAF5E8`, `#FFFFFF`, `#E5DEC9`, `#1F2421`, `#6B6559`) tại một nơi duy nhất (`css/tokens.css`) nên nhất quán và dễ bảo trì.
  - Có thể chuyển sang file Tailwind CSS biên dịch sẵn (`css/tailwind.min.css`) ở Phase 2 nếu cần chạy offline hoàn toàn trong mạng LAN không Internet.
- **Alternatives considered**:
  - *CSS thuần 100%*: Hoàn toàn offline nhưng viết dài hơn cho responsive grid và spacing.
  - *Bootstrap*: Phong cách nặng nề, xung đột thẩm mỹ kem ấm tối giản của KeyVolume, vi phạm Nguyên tắc V.

## 3. Tầng lưu trữ & Khả năng nâng cấp Phase 2
- **Decision**: Thiết kế **`Store` bất đồng bộ (`async/await`)** gọi qua interface **`StorageAdapter`**.
  - Phase 1: `LocalStorageAdapter` (bọc dữ liệu đồng bộ thành `Promise` để giữ cùng hợp đồng bất đồng bộ).
  - Phase 2: `GoogleSheetsAdapter` (giao tiếp Google Apps Script Web App) hoặc `SupabaseAdapter` (REST API).
- **Rationale**:
  - Nếu Phase 1 viết hàm đồng bộ (`store.getAll()`), đến Phase 2 nối API mạng sẽ phải sửa hàng loạt nơi gọi trong UI thành `async/await`. Làm `async` ngay từ đầu giúp hoán đổi adapter gần như chỉ cần sửa `js/config.js`.
  - Lưu cả 3 collection trong 1 key duy nhất (`kv_dashboard_data_v1`) ở `localStorage` kèm `schemaVersion` giúp backup/restore atomic và dễ kiểm tra lỗi.
- **Alternatives considered**:
  - *Gọi `localStorage` trực tiếp trong từng tab*: Vi phạm Nguyên tắc II, không thể nâng cấp lên Google Sheets mà không viết lại UI.
  - *IndexedDB*: Phức tạp quá mức cho vài trăm bản ghi quản trị nội bộ.

## 4. Cơ chế Điều hướng (Routing) & Mở rộng Module
- **Decision**: **Hash-based Router (`#dashboard`, `#schedule`, `#payroll`, `#bills`)** kết hợp **Module Registry (`js/modules/registry.js`)** và hỗ trợ query param trong hash (ví dụ `#schedule?status=pending`, `#bills?status=attention`, `#payroll?month=2026-12`).
- **Rationale**:
  - Chạy ổn định trên mọi static hosting (GitHub Pages, Cloudflare Pages, Python HTTP Server) mà không cần cấu hình rewrite URL phía server.
  - Hỗ trợ điều hướng trực tiếp từ thẻ KPI trên Tổng quan sang đúng phân hệ kèm bộ lọc sẵn.
  - Khi thêm phân hệ tương lai (*Quản lý học viên*, *Doanh thu/Chi phí*, *Tài sản*), chỉ cần tạo file module mới và thêm 1 entry vào `registry.js`.
- **Alternatives considered**:
  - *History API (`pushState`)*: Dễ lỗi 404 khi F5 trên static server không hỗ trợ SPA fallback.

## 5. Môi trường chạy local & Tránh lỗi CORS của ES Modules
- **Decision**: Chạy qua static HTTP server nhẹ tại local (`python3 -m http.server 8080` hoặc VS Code Live Server) và deploy lên static host (GitHub Pages / Cloudflare Pages / Netlify).
- **Rationale**:
  - Trình duyệt hiện đại chặn `<script type="module">` khi mở trực tiếp bằng đường dẫn `file://`. Dùng `python3 -m http.server` sẵn có trên macOS không cần cài thêm phần mềm nào.
- **Alternatives considered**:
  - *Gộp toàn bộ JS vào 1 file classic script*: Làm mất cấu trúc module sạch và khó bảo trì khi mở rộng.

## 6. Giao tiếp Google Sheets + Google Apps Script ở Phase 2
- **Decision**: Ở Phase 2, gửi request `POST` tới Apps Script Web App bằng `Content-Type: text/plain;charset=utf-8` (body là JSON string).
- **Rationale**:
  - Google Apps Script Web App không xử lý CORS preflight `OPTIONS` tốt cho `application/json`. Gửi `text/plain` là "simple request" theo chuẩn CORS, giúp trình duyệt gọi thẳng không bị chặn và Apps Script vẫn parse JSON qua `JSON.parse(e.postData.contents)`.
- **Alternatives considered**:
  - *Gửi `application/json`*: Thường bị trình duyệt chặn CORS preflight khi gọi từ domain khác.
  - *Dựng proxy backend*: Vi phạm định hướng gọn nhẹ không server riêng của dự án.

## 7. An toàn dữ liệu & Bảo mật XSS
- **Decision**: Mọi chuỗi động từ người dùng/JSON khi đưa vào HTML template **MUST** đi qua `escapeHtml()` trong `js/ui/formatters.js`, và các action nút bấm dùng `data-action` / `data-id` với event delegation thay vì nhúng chuỗi JS inline `onclick="..."`.
- **Rationale**:
  - Loại bỏ nguy cơ XSS kể cả khi người dùng import file JSON từ nguồn ngoài.
  - Tránh lỗi phá vỡ DOM khi tên công việc/ghi chú chứa dấu nháy kép `"` hoặc ký tự `<`, `>`.
