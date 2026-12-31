> **Ghi chú đồng bộ Spec Kit:** File này là bản đồng bộ đầy đủ tại thư mục gốc của [specs/001-dashboard-quan-tri-mvp/spec.md](./specs/001-dashboard-quan-tri-mvp/spec.md) để thuận tiện duyệt nhanh.

# Feature Specification: DASHBOARD QUẢN TRỊ — MVP (KeyVolume Group)

**Feature Branch**: `001-dashboard-quan-tri-mvp`

**Created**: `2026-12-31`

**Status**: Draft (Chờ duyệt trước khi lập trình)

**Input**: Xây dựng web app nội bộ **DASHBOARD QUẢN TRỊ** (Quản Trị Nội Bộ — KeyVolume Group) phiên bản MVP chạy nhẹ, giao diện sạch theo thẩm mỹ KeyVolume, gồm 4 phân hệ (*Tổng quan*, *Lịch & Công việc*, *Bảng lương nhân viên*, *Hóa đơn & Chi phí định kỳ*), lưu trữ cục bộ bằng `localStorage` kèm *Khôi phục dữ liệu mẫu* và *Xuất/Nhập JSON*, tách lớp dữ liệu sẵn sàng mở rộng sang Google Sheets API hoặc Supabase ở Giai đoạn 2.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tổng quan (Dashboard) & Điều hướng nhanh (Priority: P1)

Với tư cách là quản trị viên nội bộ KeyVolume Group, tôi muốn mở trang **Tổng quan** ngay khi vào ứng dụng để nắm nhanh tình hình lịch dạy/công việc sắp tới, tổng quỹ lương tháng hiện tại và các hóa đơn định kỳ sắp đến hạn hoặc quá hạn, và có thể bấm thẳng vào từng thẻ KPI để nhảy sang phân hệ chi tiết tương ứng.

**Why this priority**: Đây là điểm vào chính giúp quản trị viên nắm bắt toàn bộ nhịp vận hành trong vòng vài giây mà không phải mở lần lượt từng tab.

**Independent Test**: Nạp dữ liệu mẫu, mở `#dashboard`, kiểm tra 3 thẻ KPI hiển thị chính xác theo dữ liệu hiện có, sau đó bấm từng thẻ KPI để xác minh ứng dụng chuyển đúng sang `#schedule`, `#payroll` và `#bills`.

**Acceptance Scenarios**:

1. **Given** ứng dụng đã nạp dữ liệu mẫu gồm lịch chưa hoàn thành, bảng lương tháng hiện tại và hóa đơn chưa đóng, **When** người dùng truy cập trang Tổng quan, **Then** hệ thống hiển thị đủ 3 thẻ KPI:
   - *Lịch & Công việc sắp tới*: số mục chưa hoàn thành (trong đó nêu rõ số mục hôm nay / 7 ngày tới).
   - *Tổng quỹ lương tháng hiện tại*: tổng `netSalary` của kỳ lương đang chọn, kèm số nhân viên đã thanh toán / tổng số nhân viên.
   - *Hóa đơn định kỳ cần chú ý*: số hóa đơn chưa đóng sắp đến hạn (trong 5 ngày tới) hoặc quá hạn, kèm tổng số tiền dự kiến cần chi.
2. **Given** người dùng đang ở trang Tổng quan, **When** bấm vào thẻ KPI *Lịch & Công việc sắp tới*, **Then** ứng dụng chuyển sang phân hệ *Lịch & Công việc* với bộ lọc trạng thái `Chưa hoàn thành`.
3. **Given** người dùng đang ở trang Tổng quan, **When** bấm vào thẻ KPI *Tổng quỹ lương tháng hiện tại*, **Then** ứng dụng chuyển sang phân hệ *Bảng lương nhân viên* đúng kỳ lương tháng hiện tại.
4. **Given** người dùng đang ở trang Tổng quan, **When** bấm vào thẻ KPI *Hóa đơn định kỳ cần chú ý*, **Then** ứng dụng chuyển sang phân hệ *Hóa đơn & Chi phí định kỳ* với bộ lọc trạng thái `Chưa đóng`.
5. **Given** người dùng cập nhật trạng thái một lịch, nhân viên hoặc hóa đơn ở tab chi tiết, **When** quay lại trang Tổng quan, **Then** toàn bộ thẻ KPI và 2 danh sách tóm tắt (*Lịch sắp tới* và *Hóa đơn sắp đến hạn*) tự động phản ánh số liệu mới nhất.

---

### User Story 2 - Quản lý Lịch & Công việc (Priority: P1)

Với tư cách là quản trị viên, tôi muốn thêm, sửa, xóa và đánh dấu hoàn thành các mục lịch trình được phân loại theo 3 nhóm (*Lịch dạy*, *Công việc*, *Họp*), đồng thời lọc theo nhóm, trạng thái và tìm kiếm nhanh để kiểm soát tiến độ công việc hằng ngày.

**Why this priority**: Lịch dạy và đầu việc vận hành là hoạt động xảy ra liên tục mỗi ngày tại KeyVolume Group.

**Independent Test**: Tạo mới 1 mục *Lịch dạy*, lọc theo nhóm *Lịch dạy* + trạng thái *Chưa hoàn thành*, bấm đánh dấu hoàn thành 1 chạm, tải lại trang kiểm tra dữ liệu vẫn giữ nguyên, sửa tiêu đề rồi xóa mục đó có hộp thoại xác nhận.

**Acceptance Scenarios**:

1. **Given** người dùng đang ở phân hệ *Lịch & Công việc*, **When** bấm *Thêm mới*, điền đầy đủ tiêu đề, nhóm (*Lịch dạy* / *Công việc* / *Họp*), ngày, giờ bắt đầu/kết thúc, người phụ trách, địa điểm và bấm *Lưu*, **Then** mục mới xuất hiện ngay trong danh sách theo thứ tự ngày/giờ tăng dần và được lưu bền vững sau khi tải lại trang.
2. **Given** một mục đang ở trạng thái `pending` (*Chưa hoàn thành*), **When** người dùng bấm trực tiếp nút/checkbox hoàn thành trên dòng đó, **Then** trạng thái chuyển ngay sang `completed` (*Đã hoàn thành*), ghi nhận thời điểm `completedAt`, và cập nhật lại KPI Tổng quan.
3. **Given** danh sách có đủ 3 nhóm và cả 2 trạng thái, **When** người dùng chọn lọc nhóm (*Tất cả* / *Lịch dạy* / *Công việc* / *Họp*), trạng thái (*Tất cả* / *Chưa hoàn thành* / *Đã hoàn thành*) hoặc gõ từ khóa tìm kiếm (khớp tiêu đề, người phụ trách, địa điểm), **Then** danh sách cập nhật tức thì chỉ hiển thị các mục thỏa mãn đồng thời mọi điều kiện lọc.
4. **Given** người dùng muốn chỉnh sửa hoặc xóa một mục, **When** bấm *Sửa* thì form được điền sẵn đúng dữ liệu hiện tại; **When** bấm *Xóa* và xác nhận trong hộp thoại, **Then** mục bị xóa vĩnh viễn và KPI được tính lại.

---

### User Story 3 - Quản lý Bảng lương nhân viên (Priority: P1)

Với tư cách là quản trị viên, tôi muốn quản lý bảng lương theo từng tháng cho từng nhân viên gồm lương cứng, phụ cấp, thưởng và khấu trừ; hệ thống tự động tính `Thực lãnh` và `Tổng quỹ lương`, đồng thời cho phép bấm trực tiếp để chuyển trạng thái *Chưa thanh toán / Đã thanh toán*.

**Why this priority**: Đảm bảo tính chính xác tài chính và minh bạch tiến độ chi trả lương nội bộ hàng tháng.

**Independent Test**: Chọn tháng hiện tại, thêm nhân viên với `baseSalary = 12000000`, `allowance = 1500000`, `bonus = 1000000`, `deduction = 500000`; xác minh `Thực lãnh` hiển thị `14.000.000 ₫` ngay khi nhập, `Tổng quỹ lương` tăng thêm `14.000.000 ₫`, bấm badge trạng thái để chuyển sang *Đã thanh toán* và kiểm tra bền vững sau reload.

**Acceptance Scenarios**:

1. **Given** người dùng đang ở phân hệ *Bảng lương nhân viên*, **When** mở form *Thêm / Sửa nhân viên* và thay đổi bất kỳ giá trị nào trong `Lương cứng`, `Phụ cấp`, `Thưởng`, `Khấu trừ`, **Then** ô xem trước `Thực lãnh` tự động tính lại tức thì theo công thức `netSalary = baseSalary + allowance + bonus - deduction`.
2. **Given** bảng lương của tháng được chọn có nhiều nhân viên, **When** dữ liệu được hiển thị, **Then** thanh tổng hợp đầu bảng hiển thị chính xác 3 chỉ số: *Tổng quỹ lương*, *Đã thanh toán* (tổng tiền + số người), và *Còn phải trả* (tổng tiền + số người).
3. **Given** một dòng nhân viên đang có trạng thái `unpaid` (*Chưa thanh toán*), **When** người dùng bấm trực tiếp vào nút trạng thái trên dòng đó, **Then** trạng thái chuyển ngay sang `paid` (*Đã thanh toán*), lưu mốc `paidAt` và cập nhật lại thanh tổng hợp lẫn KPI Tổng quan; bấm lại sẽ chuyển ngược về `unpaid` và xóa `paidAt`.
4. **Given** người dùng đổi bộ lọc tháng (`YYYY-MM`), **When** chọn một tháng khác, **Then** bảng chỉ hiển thị và tính tổng cho các bản ghi thuộc tháng đó (hiển thị trạng thái rỗng kèm gợi ý thêm mới nếu tháng chưa có dữ liệu).

---

### User Story 4 - Quản lý Hóa đơn & Chi phí định kỳ (Priority: P1)

Với tư cách là quản trị viên, tôi muốn theo dõi lịch đóng các chi phí định kỳ như tiền điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế... kèm ngày đến hạn, số tiền dự kiến/thực tế, và trạng thái *Chưa đóng / Đã đóng* để không bỏ sót hạn thanh toán.

**Why this priority**: Ngăn ngừa trễ hạn các khoản bắt buộc (đặc biệt BHXH, thuế, thuê mặt bằng, điện nước).

**Independent Test**: Thêm hóa đơn `BHXH Cơ sở Hưng Phú` với `dueDate` trong 3 ngày tới và `expectedAmount = 6800000`, xác minh hệ thống gắn nhãn cảnh báo *Sắp đến hạn* và hiển thị lên Dashboard; bấm chuyển sang *Đã đóng* và xác nhận `actualAmount` được ghi nhận cùng `paidAt`.

**Acceptance Scenarios**:

1. **Given** hóa đơn có trạng thái `unpaid` và `dueDate < hôm nay`, **When** hiển thị danh sách, **Then** hóa đơn được gắn nhãn nổi bật *Quá hạn* (màu đỏ đất) và đếm vào nhóm cần chú ý trên Tổng quan.
2. **Given** hóa đơn có trạng thái `unpaid` và `hôm nay <= dueDate <= hôm nay + 5 ngày`, **When** hiển thị danh sách, **Then** hóa đơn được gắn nhãn nổi bật *Sắp đến hạn* (màu hổ phách) và đếm vào nhóm cần chú ý trên Tổng quan.
3. **Given** một hóa đơn chưa đóng (`actualAmount` có thể chưa nhập), **When** người dùng bấm trực tiếp nút chuyển sang *Đã đóng*, **Then** trạng thái chuyển thành `paid`, ghi nhận `paidAt`, và nếu `actualAmount` đang trống (`null`) thì hệ thống tự gán bằng `expectedAmount` để tính tổng thực chi chính xác (người dùng vẫn sửa lại số thực tế được sau đó).
4. **Given** người dùng lọc theo trạng thái (*Tất cả* / *Chưa đóng* / *Đã đóng* / *Quá hạn & Sắp đến hạn*) hoặc danh mục (*Điện/Nước*, *Internet*, *Thuê văn phòng*, *BHXH*, *Thuế*, *Khác*), **Then** danh sách và tổng dự kiến / thực chi của tập lọc cập nhật chính xác tức thì.

---

### User Story 5 - Sao lưu JSON, Khôi phục dữ liệu mẫu & Responsive (Priority: P2)

Với tư cách là quản trị viên, tôi muốn xuất toàn bộ dữ liệu ra file JSON để sao lưu, nhập lại file JSON khi đổi trình duyệt/máy tính, khôi phục dữ liệu mẫu khi cần thử nghiệm, và thao tác thuận tiện trên cả MacBook Pro lẫn điện thoại.

**Why this priority**: Đảm bảo an toàn dữ liệu khi MVP lưu cục bộ trên trình duyệt và cho phép kiểm tra nhanh lịch/hóa đơn trên điện thoại.

**Independent Test**: Xuất file JSON -> bấm *Khôi phục dữ liệu mẫu* (xác nhận) -> sửa 1 bản ghi -> nhập lại file JSON vừa xuất -> xác minh 100% bản ghi trở về đúng trạng thái trước khi reset; kiểm tra layout ở `1440px` và `390px`.

**Acceptance Scenarios**:

1. **Given** người dùng có dữ liệu trong ứng dụng, **When** bấm *Xuất JSON*, **Then** trình duyệt tải xuống file `keyvolume-dashboard-backup-YYYY-MM-DD.json` chứa envelope chuẩn (`schemaVersion`, `appName`, `exportedAt`, `data`).
2. **Given** người dùng bấm *Nhập JSON* và chọn một file hợp lệ, **When** xác nhận nhập dữ liệu, **Then** hệ thống thay thế dữ liệu hiện tại, lưu vào bộ nhớ cục bộ, làm mới giao diện và hiển thị thông báo thành công kèm số bản ghi đã nạp của từng phân hệ.
3. **Given** người dùng chọn một file JSON hỏng cú pháp, sai `schemaVersion` hoặc thiếu cấu trúc bắt buộc, **When** hệ thống kiểm tra, **Then** ứng dụng từ chối nhập, giữ nguyên dữ liệu cũ không mất mát và hiển thị thông báo lỗi cụ thể dễ hiểu.
4. **Given** người dùng bấm *Khôi phục dữ liệu mẫu* và xác nhận trong hộp thoại, **Then** toàn bộ dữ liệu được đưa về bộ mẫu chuẩn của KeyVolume Group (có sẵn lịch dạy/công việc/họp, bảng lương nhân viên và hóa đơn gồm điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế).
5. **Given** người dùng mở ứng dụng trên điện thoại (`390px`), **When** bấm nút menu trên topbar, **Then** sidebar trượt mượt từ bên trái vào màn hình (kèm backdrop mờ) và tự đóng sau khi chọn tab hoặc bấm ra ngoài; không có thanh cuộn ngang ở cấp độ toàn trang.

---

### Edge Cases

- **Lần đầu mở ứng dụng (`localStorage` trống)**: Tự động khởi tạo bộ dữ liệu mẫu KeyVolume Group hợp lý với ngày động quanh ngày hiện tại (để luôn có mục *sắp tới*, *sắp đến hạn* và *quá hạn* minh họa trực quan).
- **Dữ liệu `localStorage` bị lỗi / JSON hỏng**: Bắt ngoại lệ an toàn, không làm trắng trang; hiển thị thông báo cảnh báo và cung cấp thao tác khôi phục dữ liệu mẫu.
- **Nhập file JSON thiếu trường hoặc sai kiểu dữ liệu**: Kiểm tra tính hợp lệ từng mảng (`schedules`, `payroll`, `bills`) và các trường bắt buộc trước khi ghi đè; nếu bất kỳ bản ghi nào sai chuẩn thì hủy toàn bộ giao dịch nhập (all-or-nothing).
- **Khấu trừ lớn hơn tổng thu nhập (`deduction > baseSalary + allowance + bonus`)**: Vẫn cho phép tính `netSalary` âm hoặc cảnh báo nhẹ bằng chữ màu đỏ đất trong form/bảng để quản trị viên kiểm tra lại số liệu nhập nhầm.
- **Hóa đơn đóng khi chưa điền số tiền thực tế**: Khi chuyển `unpaid -> paid` mà `actualAmount` đang là `null`, tự động điền `expectedAmount` làm mặc định và cho phép người dùng chỉnh sửa sau.
- **Danh sách rỗng sau khi lọc**: Hiển thị trạng thái trống (empty state) thân thiện kèm nút *Xóa bộ lọc* hoặc *Thêm mới*.
- **Dữ liệu chứa ký tự đặc biệt / mã HTML (`<script>`, `"`, `'`)**: Mọi chuỗi khi hiển thị đều được escape an toàn, không thực thi mã script.
- **Chế độ giảm chuyển động (`prefers-reduced-motion: reduce`)**: Mọi transition/animation drawer, modal, toast và hover được rút gọn về tối thiểu/tắt hẳn.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống **MUST** cung cấp thanh điều hướng gồm đúng 4 phân hệ MVP (*Tổng quan*, *Lịch & Công việc*, *Bảng lương nhân viên*, *Hóa đơn & Chi phí định kỳ*) và cụm tiện ích dữ liệu (*Xuất JSON*, *Nhập JSON*, *Khôi phục dữ liệu mẫu*).
- **FR-002**: Hệ thống **MUST** sử dụng cơ chế định tuyến dạng hash (`#dashboard`, `#schedule`, `#payroll`, `#bills`) và module registry khai báo để cho phép thêm tab mới về sau mà không sửa logic các tab cũ.
- **FR-003**: Trang *Tổng quan* **MUST** hiển thị 3 thẻ KPI tương tác (*Lịch & Công việc sắp tới*, *Tổng quỹ lương tháng hiện tại*, *Hóa đơn định kỳ cần chú ý*); bấm vào từng thẻ **MUST** điều hướng đến đúng phân hệ chi tiết (và áp dụng bộ lọc tương ứng cho Lịch/Hóa đơn).
- **FR-004**: Trang *Tổng quan* **MUST** hiển thị 2 khối danh sách tóm tắt: tối đa 5 mục lịch chưa hoàn thành sắp tới và tối đa 5 hóa đơn chưa đóng ưu tiên quá hạn/sắp đến hạn.
- **FR-005**: Phân hệ *Lịch & Công việc* **MUST** hỗ trợ đầy đủ thao tác Thêm, Sửa, Xóa (có hộp thoại xác nhận) và đánh dấu hoàn thành 1 chạm (`pending <-> completed`).
- **FR-006**: Phân hệ *Lịch & Công việc* **MUST** phân loại theo đúng 3 nhóm (`teaching` — *Lịch dạy*, `task` — *Công việc*, `meeting` — *Họp*) và hỗ trợ lọc kết hợp theo nhóm, trạng thái và từ khóa tìm kiếm.
- **FR-007**: Phân hệ *Bảng lương nhân viên* **MUST** hỗ trợ lọc theo tháng (`YYYY-MM`), Thêm, Sửa, Xóa (có xác nhận) nhân viên với các trường `baseSalary`, `allowance`, `bonus`, `deduction`.
- **FR-008**: Hệ thống **MUST** tự động tính `netSalary = baseSalary + allowance + bonus - deduction` ngay trong form khi nhập và tính lại chính xác `Tổng quỹ lương`, `Đã thanh toán`, `Còn phải trả` mỗi khi dữ liệu thay đổi.
- **FR-009**: Phân hệ *Bảng lương nhân viên* **MUST** cho phép bấm trực tiếp vào trạng thái từng dòng để chuyển đổi `unpaid <-> paid` và tự động cập nhật `paidAt`.
- **FR-010**: Phân hệ *Hóa đơn & Chi phí định kỳ* **MUST** hỗ trợ Thêm, Sửa, Xóa (có xác nhận) các khoản chi định kỳ (bao gồm điện, nước, internet, thuê văn phòng, **BHXH Cơ sở Hưng Phú**, thuế, khác) với `dueDate`, `expectedAmount`, `actualAmount`, `recurrence` và trạng thái.
- **FR-011**: Hệ thống **MUST** tự động gắn nhãn *Quá hạn* cho hóa đơn `unpaid` có `dueDate < hôm nay` và *Sắp đến hạn* cho hóa đơn `unpaid` có `dueDate` trong vòng 5 ngày kể từ hôm nay.
- **FR-012**: Phân hệ *Hóa đơn & Chi phí định kỳ* **MUST** cho phép bấm trực tiếp để chuyển trạng thái `unpaid <-> paid`, tự động cập nhật `paidAt` và gán `actualAmount = expectedAmount` nếu trước đó `actualAmount` đang trống.
- **FR-013**: Hệ thống **MUST** lưu trữ cục bộ bền vững mọi thay đổi qua lớp dữ liệu trung gian (không gọi trực tiếp `localStorage` từ giao diện) và tự động nạp dữ liệu mẫu ở lần truy cập đầu tiên.
- **FR-014**: Hệ thống **MUST** hỗ trợ *Xuất JSON* theo schema chuẩn (`schemaVersion: "1.0.0"`), *Nhập JSON* có kiểm tra hợp lệ toàn bộ trước khi ghi đè (atomic), và *Khôi phục dữ liệu mẫu* có xác nhận.
- **FR-015**: Hệ thống **MUST** tuân thủ bộ nhận diện KeyVolume: nền `#FAF5E8`, thẻ `#FFFFFF`, viền `#E5DEC9`, chữ chính `#1F2421`, chữ phụ `#6B6559`, font **Be Vietnam Pro**, định dạng số tiền `vi-VN` (`₫`) dùng `tabular-nums`.
- **FR-016**: Hệ thống **MUST** có chuyển động giao diện tối giản (`100ms–250ms`, ưu tiên `transform`/`opacity`) và tôn trọng `prefers-reduced-motion: reduce`.
- **FR-017**: Hệ thống **MUST** hoạt động chuẩn responsive trên cả desktop màn hình rộng (MacBook Pro `>= 1024px`, sidebar cố định) và điện thoại (`< 1024px`, topbar + sidebar trượt), không tràn ngang cấp toàn trang.
- **FR-018**: Hệ thống **MUST** escape an toàn mọi chuỗi do người dùng nhập hoặc import trước khi render vào DOM.

---

### Cấu trúc dữ liệu JSON chuẩn (MVP Schemas)

#### 1. Backup Envelope (`localStorage` & File Xuất/Nhập JSON)
```json
{
  "schemaVersion": "1.0.0",
  "appName": "DASHBOARD QUẢN TRỊ - KeyVolume Group",
  "exportedAt": "2026-12-31T08:30:00.000Z",
  "data": {
    "schedules": [],
    "payroll": [],
    "bills": []
  }
}
```
- `schemaVersion`: chuỗi `"1.0.0"` (bắt buộc để kiểm tra tương thích khi Import/Migrate sang Google Sheets).
- `appName`: chuỗi định danh ứng dụng.
- `exportedAt`: ISO-8601 datetime UTC.
- `data`: object chứa đúng 3 mảng `schedules`, `payroll`, `bills`.

#### 2. Module Lịch & Công việc (`schedules[]` — `ScheduleItem`)
```json
{
  "id": "sch-001",
  "title": "Dạy lớp KeyVolume Pro - Buổi 4",
  "category": "teaching",
  "date": "2027-01-02",
  "startTime": "18:30",
  "endTime": "20:30",
  "assignee": "Bùi Trọng Đức",
  "location": "Phòng 01 - Cơ sở Hưng Phú",
  "notes": "Chuẩn bị giáo án thực hành",
  "status": "pending",
  "completedAt": null,
  "createdAt": "2026-12-31T08:00:00.000Z",
  "updatedAt": "2026-12-31T08:00:00.000Z"
}
```
- `category`: enum `"teaching" | "task" | "meeting"`.
- `date`: ISO date `"YYYY-MM-DD"`.
- `startTime` / `endTime`: `"HH:mm"` (hoặc `""` nếu không cố định giờ).
- `status`: enum `"pending" | "completed"`.
- `completedAt`: ISO datetime string hoặc `null`.

#### 3. Module Bảng lương & Phiếu lương nhân viên (`payroll[]` — `PayrollRecord`)
```json
{
  "id": "pay-001",
  "month": "2026-11",
  "employeeCode": "NV01",
  "employeeName": "Nguyễn Ngọc Thiên Thanh",
  "role": "Phó giám đốc",
  "department": "Ban giám đốc",
  "paymentDate": "2026-11-05",
  "preparedBy": "Bùi Trọng Đức",
  "baseSalary": 15000000,
  "mealAllowance": 900000,
  "fuelAllowance": 0,
  "overtimePay": 2000000,
  "attendanceBonus": 0,
  "revenueBonus": 3900000,
  "revenueBonusLabel": "Doanh thu công ty + 5%",
  "bhxh": 3750000,
  "bhyt": 675000,
  "bhtn": 300000,
  "bhtnld": 75000,
  "companyCoversInsurance": true,
  "pitTax": 0,
  "otherDeduction": 0,
  "allowance": 900000,
  "bonus": 5900000,
  "grossIncome": 21800000,
  "insuranceTotal": 4800000,
  "deduction": 0,
  "netSalary": 21800000,
  "status": "unpaid",
  "paidAt": null,
  "notes": "",
  "createdAt": "2026-12-31T08:00:00.000Z",
  "updatedAt": "2026-12-31T08:00:00.000Z"
}
```
- `month`: định dạng `"YYYY-MM"`.
- Tương thích ngược với bản ghi cũ chỉ có `baseSalary`, `allowance`, `bonus`, `deduction`.
- `grossIncome`, `insuranceTotal`, `deduction`, `netSalary` luôn được tính lại tự động bởi store theo `companyCoversInsurance`.
- Hỗ trợ xem & in **Phiếu lương nhân viên văn phòng — CÔNG TY TNHH Keyvolume Group** trực tiếp qua `window.print()`.
- `status`: enum `"unpaid" | "paid"`; `paidAt`: ISO datetime string hoặc `null`.

#### 4. Module Hóa đơn & Chi phí định kỳ (`bills[]` — `RecurringBill`)
```json
{
  "id": "bill-001",
  "seriesId": "series-bhxh-hung-phu",
  "name": "BHXH Cơ sở Hưng Phú",
  "category": "insurance",
  "billingMonth": "2027-01",
  "startDate": "2026-05-01",
  "endDate": null,
  "dueDay": 3,
  "dueDate": "2027-01-03",
  "recurrence": "monthly",
  "amount": 6800000,
  "status": "unpaid",
  "paidAt": null,
  "provider": "BHXH Quận 8",
  "notes": "Đóng trước ngày 05 hàng tháng",
  "createdAt": "2026-12-31T08:00:00.000Z",
  "updatedAt": "2026-12-31T08:00:00.000Z"
}
```
- `seriesId`: mã nhóm các kỳ thuộc cùng một hợp đồng/khoản chi định kỳ (dùng chống sinh trùng).
- `category`: enum `"utilities" | "internet" | "rent" | "insurance" | "tax" | "other"`.
- `billingMonth`: định dạng `"YYYY-MM"` (tự suy ra từ `dueDate`).
- `startDate` / `endDate`: ngày bắt đầu hợp đồng (`YYYY-MM-DD`) và ngày kết thúc hợp đồng (`null` nếu vô thời hạn).
- `dueDay`: ngày nhắc đóng trong mỗi kỳ (`1..31`, tự kẹp cuối tháng).
- `dueDate`: ISO date `"YYYY-MM-DD"` của kỳ hiện tại.
- `recurrence`: enum `"monthly" | "quarterly" | "yearly" | "one_time"`.
- `amount`: số tiền thực đóng, số nguyên VND `>= 0` (tương thích ngược đọc từ `actualAmount ?? expectedAmount` nếu nhập dữ liệu cũ).
- `status`: enum `"unpaid" | "paid"`. Khi chuyển `unpaid -> paid` với khoản lặp lại, tự động sinh kỳ nhắc tiếp theo cho tới `endDate`.
- `paidAt`: ISO datetime string hoặc `null`.

---

### Key Entities

- **ScheduleItem (Lịch & Công việc)**: Một sự kiện dạy học, công việc vận hành hoặc buổi họp có phân loại nhóm, ngày/giờ, người phụ trách và trạng thái hoàn thành.
- **PayrollRecord (Bảng lương nhân viên)**: Hồ sơ lương của một nhân viên trong một kỳ tháng xác định (`month`), chứa các thành phần thu nhập/khấu trừ, thực lãnh tính tự động và trạng thái chi trả.
- **RecurringBill (Hóa đơn & Chi phí định kỳ)**: Một khoản chi định kỳ theo kỳ tháng (`billingMonth`) có ngày đến hạn, chu kỳ lặp, số tiền dự kiến/thực tế và trạng thái thanh toán.
- **BackupPayload (Gói sao lưu)**: Envelope chuẩn hóa phiên bản (`schemaVersion`) bao bọc 3 tập dữ liệu phục vụ lưu trữ, xuất/nhập JSON và di trú lên Phase 2.

---

### Ranh giới cấm & Ngoài phạm vi MVP *(Forbidden Boundaries)*

#### Cấm tuyệt đối trong Giai đoạn 1 (MVP)
- **KHÔNG** dựng backend server riêng (Node/Express, Python/FastAPI, PHP, Go...) hoặc kết nối database server (PostgreSQL, MySQL, MongoDB, Firebase).
- **KHÔNG** thêm hệ thống đăng nhập, phân quyền (Auth/RBAC) hoặc đa người dùng trong MVP.
- **KHÔNG** dùng framework frontend nặng (React, Vue, Angular, Next.js, Nuxt, Svelte) hoặc build toolchain (Webpack, Vite, Parcel, Babel, TypeScript compiler) làm mất tính "web tĩnh thuần chạy ngay".
- **KHÔNG** cài thêm thư viện cồng kềnh không cần thiết (Bootstrap, jQuery, Chart.js, D3, Moment.js, Lodash, FontAwesome full bundle).
- **KHÔNG** gọi trực tiếp `localStorage` hoặc `fetch` bên trong các module UI.

#### Ngoài phạm vi MVP (để dành Giai đoạn 2+)
- Kết nối ghi/đọc thật với **Google Sheets + Google Apps Script** hoặc **Supabase** (MVP chỉ chuẩn bị sẵn interface/adapter skeleton).
- Thông báo nhắc hạn tự động qua Email, Zalo OA, Telegram.
- Xuất phiếu lương PDF hoặc báo cáo Excel `.xlsx`.
- Các phân hệ mở rộng trong tương lai: *Quản lý học viên*, *Doanh thu/Chi phí*, *Tài sản*.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Quản trị viên hoàn tất thao tác thêm mới một mục lịch, một dòng lương hoặc một hóa đơn định kỳ trong **dưới 20 giây** từ bất kỳ màn hình nào.
- **SC-002**: Chuyển đổi trạng thái (hoàn thành lịch / thanh toán lương / đóng hóa đơn) chỉ cần **1 lần bấm**, cập nhật KPI Tổng quan và bảng tổng hợp tức thì trong **dưới 50ms**.
- **SC-003**: **100%** thay đổi dữ liệu được giữ nguyên sau khi tải lại trang (`F5` / đóng mở lại tab trình duyệt trên cùng nguồn gốc).
- **SC-004**: Chu trình kiểm chứng *Xuất JSON -> Khôi phục dữ liệu mẫu -> Nhập lại JSON* bảo toàn **100%** số lượng bản ghi và mọi giá trị trường; file JSON sai cấu trúc bị từ chối với tỷ lệ **100%** mà không làm mất dữ liệu hiện có.
- **SC-005**: Không phát sinh tràn ngang toàn trang (`document.documentElement.scrollWidth <= window.innerWidth`) tại cả 2 kích thước chuẩn: Desktop MacBook Pro (`1440×900`) và Mobile (`390×844`).
- **SC-006**: **100%** hiệu ứng chuyển động giao diện có thời lượng nằm trong khoảng `100ms–250ms` và bị tắt khi người dùng bật `prefers-reduced-motion: reduce`.
- **SC-007**: **0 lỗi runtime** (`console.error`) trong suốt quá trình chạy toàn bộ 6 kịch bản kiểm thử đầu-cuối; **0 lời gọi** `localStorage` trực tiếp trong `js/modules/*`.

---

## Assumptions

- Ứng dụng MVP do 1 quản trị viên nội bộ (hoặc một số ít người dùng nội bộ trên cùng thiết bị) sử dụng; nhu cầu chia sẻ thời gian thực nhiều thiết bị sẽ chuyển sang Google Sheets / Supabase ở Phase 2.
- Tiền tệ mặc định là Việt Nam Đồng (`VND`, ký hiệu `₫`), số nguyên không lẻ thập phân.
- Kỳ lương mặc định khi mở tab *Bảng lương nhân viên* và tính KPI *Tổng quan* là tháng hiện tại theo giờ máy tính (`YYYY-MM`).
- Ngưỡng cảnh báo *Sắp đến hạn* của hóa đơn định kỳ là `5 ngày` (`0 <= dueDate - today <= 5`); có thể chỉnh trong `js/config.js`.
- Trình duyệt mục tiêu là các bản hiện đại hỗ trợ ES Modules và CSS Custom Properties (Chrome, Safari, Edge, Firefox).
- Do trình duyệt chặn ES Modules qua giao thức `file://`, khi chạy local sẽ mở qua một static server đơn giản (ví dụ `python3 -m http.server 8080` hoặc Live Server).
