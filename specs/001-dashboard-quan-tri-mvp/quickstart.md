# Quickstart & Validation Guide: DASHBOARD QUẢN TRỊ — MVP

**Feature**: `001-dashboard-quan-tri-mvp` | **Date**: `2026-12-31`

Tài liệu này hướng dẫn cách chạy và kiểm chứng đầu-cuối (end-to-end) sau khi hoàn tất giai đoạn `implement`.

---

## 1. Điều kiện & Cách chạy local (Zero-Build)

Không cần cài `npm`, `node` hay database. Chỉ cần một static HTTP server để trình duyệt nạp được ES Modules:

```bash
cd /Users/buitrongduc/QUẢN-TRỊ-DASHBOARD
python3 -m http.server 8080
```

Mở trình duyệt tại: `http://localhost:8080`

> Lưu ý: Không mở trực tiếp bằng `file:///.../index.html` vì trình duyệt sẽ chặn import ES Modules (`CORS policy`).

---

## 2. Kịch bản kiểm chứng đầu-cuối (6 Scenarios)

### Kịch bản 1 — Trang Tổng quan & Điều hướng KPI (`US1`)
1. Xóa sạch dữ liệu trình duyệt (`localStorage`) rồi tải lại trang `http://localhost:8080`.
2. **Kỳ vọng**: Tự động nạp dữ liệu mẫu KeyVolume; trang `#dashboard` hiển thị nền kem `#FAF5E8`, thẻ trắng viền `#E5DEC9`, font `Be Vietnam Pro`, đủ 3 thẻ KPI và 2 danh sách tóm tắt.
3. Bấm lần lượt từng thẻ KPI.
4. **Kỳ vọng**: Chuyển chính xác sang `#schedule?status=pending`, `#payroll?month=<tháng-hiện-tại>`, và `#bills?status=attention`.

### Kịch bản 2 — Lịch & Công việc (`US2`)
1. Vào `#schedule`, bấm **Thêm mới**, tạo 1 mục nhóm *Lịch dạy* với ngày mai, giờ `18:30–20:30`.
2. Lọc nhóm = *Lịch dạy* và trạng thái = *Chưa hoàn thành*.
3. Bấm checkbox hoàn thành trên dòng vừa tạo -> kiểm tra mục biến mất khỏi bộ lọc *Chưa hoàn thành* và xuất hiện trong *Đã hoàn thành*.
4. Tải lại trang (`F5`), kiểm tra dữ liệu vẫn giữ nguyên.
5. Bấm **Sửa** đổi tiêu đề, sau đó bấm **Xóa** và xác nhận trong hộp thoại -> kiểm tra mục đã biến mất và KPI Tổng quan giảm tương ứng.

### Kịch bản 3 — Bảng lương nhân viên (`US3`)
1. Vào `#payroll`, bấm **Thêm nhân viên**.
2. Nhập: `Lương cứng = 12000000`, `Phụ cấp = 1500000`, `Thưởng = 1000000`, `Khấu trừ = 500000`.
3. **Kỳ vọng**: Ô xem trước `Thực lãnh` hiển thị tức thì `14.000.000 ₫` ngay trước khi bấm Lưu.
4. Lưu và kiểm tra `Tổng quỹ lương` tăng đúng `14.000.000 ₫`.
5. Bấm trực tiếp badge *Chưa thanh toán* -> chuyển thành *Đã thanh toán*, chỉ số `Đã thanh toán` tăng `14.000.000 ₫` và `Còn phải trả` giảm tương ứng. Reload kiểm tra bền vững.

### Kịch bản 4 — Hóa đơn & Chi phí định kỳ (`US4`)
1. Vào `#bills`, kiểm tra có sẵn các khoản mẫu gồm điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế.
2. Tạo thêm 1 hóa đơn với `dueDate` = hôm qua (chưa đóng) và 1 hóa đơn với `dueDate` = 3 ngày tới (`actualAmount` để trống).
3. **Kỳ vọng**: Hóa đơn hôm qua có nhãn đỏ *Quá hạn*; hóa đơn 3 ngày tới có nhãn hổ phách *Sắp đến hạn*; cả hai đều được đếm trong KPI Tổng quan.
4. Bấm trực tiếp chuyển hóa đơn 3 ngày tới sang *Đã đóng*.
5. **Kỳ vọng**: Trạng thái đổi thành *Đã đóng*, `actualAmount` tự lấy theo `expectedAmount`, `paidAt` được lưu.

### Kịch bản 5 — Sao lưu JSON & Khôi phục dữ liệu mẫu (`US5`)
1. Bấm **Xuất JSON** -> xác minh tải về file `keyvolume-dashboard-backup-YYYY-MM-DD.json` chứa đủ `schemaVersion: "1.0.0"`, `schedules`, `payroll`, `bills`.
2. Tạo 1 file JSON lỗi (thiếu `data.bills` hoặc sai cú pháp) và thử **Nhập JSON**.
3. **Kỳ vọng**: Hệ thống từ chối, hiện toast/thông báo lỗi rõ ràng, dữ liệu cũ không bị thay đổi.
4. Bấm **Khôi phục dữ liệu mẫu** (xác nhận), sau đó **Nhập JSON** bằng file backup vừa xuất ở bước 1.
5. **Kỳ vọng**: 100% số lượng bản ghi và giá trị trường khôi phục đúng như thời điểm xuất.

### Kịch bản 6 — Responsive, Motion & An toàn (`US5` + Constitution)
1. Mở DevTools ở `1440×900` (MacBook Pro): kiểm tra sidebar cố định bên trái `248px`, không tràn ngang.
2. Chuyển sang `390×844` (điện thoại): kiểm tra sidebar thu gọn thành menu trượt slide-over có backdrop mờ, đóng được khi chọn tab hoặc chạm ngoài; kiểm tra `document.documentElement.scrollWidth <= window.innerWidth`.
3. Kiểm tra Browser Console: `0 console.error`.
4. Thử bật `Emulate CSS media feature prefers-reduced-motion: reduce` trong DevTools: các transition/animation drawer và modal không còn hiệu ứng trượt kéo dài.
5. Nhập thử tiêu đề có chuỗi `<img src=x onerror=alert(1)>`: xác minh hiển thị dạng text thuần, không bật alert.

---

## 3. Liên kết tham chiếu
- Đặc tả chức năng & JSON schema: [spec.md](./spec.md)
- Mô hình dữ liệu & ràng buộc: [data-model.md](./data-model.md)
- Hợp đồng Store, Adapter & Google Sheets: [contracts/store-contract.md](./contracts/store-contract.md)
