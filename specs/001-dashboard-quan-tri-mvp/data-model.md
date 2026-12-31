# Data Model (Canonical): DASHBOARD QUẢN TRỊ — MVP

**Feature**: `001-dashboard-quan-tri-mvp` | **Date**: `2026-12-31`

Tài liệu này là nguồn chuẩn duy nhất (canonical source) cho toàn bộ thực thể, kiểu dữ liệu, ràng buộc validation, công thức tính toán và chuyển đổi trạng thái của dự án.

---

## 1. Entity: `BackupPayload` (Envelope lưu trữ & Xuất/Nhập JSON)

Được lưu tại `localStorage["kv_dashboard_data_v1"]` và dùng trực tiếp làm định dạng file `keyvolume-dashboard-backup-YYYY-MM-DD.json`.

| Field | Type | Required | Constraints / Rules |
|---|---|---|---|
| `BackupPayload.schemaVersion` | `string` | Có | Bắt buộc đúng bằng `"1.0.0"` trong MVP; từ chối Import nếu khác phiên bản hỗ trợ. |
| `BackupPayload.appName` | `string` | Có | Không rỗng; mặc định `"DASHBOARD QUẢN TRỊ - KeyVolume Group"`. |
| `BackupPayload.exportedAt` | `string` | Có | ISO-8601 datetime string (ví dụ `"2026-12-31T08:30:00.000Z"`). |
| `BackupPayload.data` | `object` | Có | Bắt buộc có đủ 3 key là mảng: `schedules`, `payroll`, `bills`. |
| `BackupPayload.data.schedules` | `ScheduleItem[]` | Có | Mọi phần tử phải thỏa ràng buộc `ScheduleItem`. |
| `BackupPayload.data.payroll` | `PayrollRecord[]` | Có | Mọi phần tử phải thỏa ràng buộc `PayrollRecord`. |
| `BackupPayload.data.bills` | `RecurringBill[]` | Có | Mọi phần tử phải thỏa ràng buộc `RecurringBill`. |

---

## 2. Entity: `ScheduleItem` (Lịch & Công việc)

| Field | Type | Required | Constraints / Rules |
|---|---|---|---|
| `ScheduleItem.id` | `string` | Có | Định danh duy nhất, không rỗng (mẫu: `sch-<timestamp>-<rand>` hoặc `sch-001`). |
| `ScheduleItem.title` | `string` | Có | Sau khi `trim()`, độ dài `1..160` ký tự. |
| `ScheduleItem.category` | `enum` | Có | Chỉ nhận: `"teaching"` (*Lịch dạy*) \| `"task"` (*Công việc*) \| `"meeting"` (*Họp*). |
| `ScheduleItem.date` | `string` | Có | Định dạng ngày hợp lệ ISO `"YYYY-MM-DD"`. |
| `ScheduleItem.startTime` | `string` | Không | Rỗng `""` hoặc giờ hợp lệ `"HH:mm"` (`00:00`–`23:59`). |
| `ScheduleItem.endTime` | `string` | Không | Rỗng `""` hoặc giờ hợp lệ `"HH:mm"`; nếu cả `startTime` và `endTime` đều có giá trị thì `endTime >= startTime`. |
| `ScheduleItem.assignee` | `string` | Không | Độ dài tối đa `100` ký tự; mặc định `""`. |
| `ScheduleItem.location` | `string` | Không | Độ dài tối đa `160` ký tự; mặc định `""`. |
| `ScheduleItem.notes` | `string` | Không | Độ dài tối đa `500` ký tự; mặc định `""`. |
| `ScheduleItem.status` | `enum` | Có | Chỉ nhận: `"pending"` (*Chưa hoàn thành*) \| `"completed"` (*Đã hoàn thành*). |
| `ScheduleItem.completedAt` | `string \| null` | Có | `null` khi `pending`; ISO-8601 datetime khi `completed`. |
| `ScheduleItem.createdAt` | `string` | Có | ISO-8601 datetime. |
| `ScheduleItem.updatedAt` | `string` | Có | ISO-8601 datetime, cập nhật mỗi khi sửa/toggle. |

### State Transition (`ScheduleItem.status`)
- `pending` -> `completed`: set `completedAt = new Date().toISOString()`, `updatedAt = now`.
- `completed` -> `pending`: set `completedAt = null`, `updatedAt = now`.

---

## 3. Entity: `PayrollRecord` (Bảng lương & Phiếu lương Keyvolume Group)

| Field | Type | Required | Constraints / Rules |
|---|---|---|---|
| `PayrollRecord.id` | `string` | Có | Định danh duy nhất, không rỗng. |
| `PayrollRecord.month` | `string` | Có | Định dạng kỳ lương `"YYYY-MM"`. |
| `PayrollRecord.employeeCode` | `string` | Không | Tối đa `30` ký tự (ví dụ `"NV01"`). |
| `PayrollRecord.employeeName` | `string` | Có | `1..120` ký tự. |
| `PayrollRecord.role` | `string` | Không | Tối đa `100` ký tự (ví dụ `"Phó giám đốc"`). |
| `PayrollRecord.department` | `string` | Không | Tối đa `100` ký tự (ví dụ `"Ban giám đốc"`). |
| `PayrollRecord.paymentDate` | `string` | Không | Rỗng hoặc ISO `"YYYY-MM-DD"`. |
| `PayrollRecord.preparedBy` | `string` | Không | Người lập phiếu, tối đa `100` ký tự. |
| `PayrollRecord.baseSalary` | `number` | Có | Lương cơ bản, số nguyên VND `>= 0`. |
| `PayrollRecord.mealAllowance` / `fuelAllowance` | `number` | Có | Phụ cấp ăn trưa / xăng xe (`>= 0`). *(Tương thích ngược đọc từ `allowance` cũ).* |
| `PayrollRecord.overtimePay` / `attendanceBonus` / `revenueBonus` | `number` | Có | Tăng ca / Thưởng chuyên cần / Doanh thu công ty + % (`>= 0`). *(Tương thích ngược đọc từ `bonus` cũ).* |
| `PayrollRecord.revenueBonusLabel` | `string` | Không | Nhãn dòng doanh thu (mặc định `"Doanh thu công ty + %"`). |
| `PayrollRecord.bhxh` / `bhyt` / `bhtn` / `bhtnld` | `number` | Có | Các khoản bảo hiểm (`>= 0`). |
| `PayrollRecord.companyCoversInsurance` | `boolean` | Có | Mặc định `true`: Công ty hỗ trợ bảo hiểm (không trừ vào thực nhận). |
| `PayrollRecord.pitTax` / `otherDeduction` | `number` | Có | Thuế TNCN / Khấu trừ khác (`>= 0`). *(Tương thích ngược đọc từ `deduction` cũ).* |
| `PayrollRecord.grossIncome` / `insuranceTotal` / `deduction` / `netSalary` | `number` | Derived | Store tự tính: `grossIncome = baseSalary + meal + fuel + ot + attendance + revenue`; `deduction = (companyCoversInsurance ? 0 : insuranceTotal) + pitTax + otherDeduction`; `netSalary = grossIncome - deduction`. |
| `PayrollRecord.status` | `enum` | Có | `"unpaid"` \| `"paid"`. |
| `PayrollRecord.paidAt` | `string \| null` | Có | `null` khi `unpaid`; ISO-8601 datetime khi `paid`. |
| `PayrollRecord.notes` | `string` | Không | Tối đa `500` ký tự (kèm các ghi chú từng khoản mục `*Note`). |

### Derived Aggregates (Theo `month`)
- `totalFund = sum(netSalary)`
- `paidTotal = sum(netSalary where status === "paid")`, `paidCount = count(status === "paid")`
- `unpaidTotal = sum(netSalary where status === "unpaid")`, `unpaidCount = count(status === "unpaid")`

### State Transition (`PayrollRecord.status`)
- `unpaid` -> `paid`: set `paidAt = new Date().toISOString()`, `updatedAt = now`.
- `paid` -> `unpaid`: set `paidAt = null`, `updatedAt = now`.

---

## 4. Entity: `RecurringBill` (Hóa đơn & Chi phí định kỳ)

| Field | Type | Required | Constraints / Rules |
|---|---|---|---|
| `RecurringBill.id` | `string` | Có | Định danh duy nhất, không rỗng (mẫu: `bill-<timestamp>-<rand>` hoặc `bill-001`). |
| `RecurringBill.seriesId` | `string` | Có | Mã nhóm hợp đồng / khoản chi định kỳ (mặc định bằng `id` khi tạo mới) để liên kết các kỳ và chống sinh trùng. |
| `RecurringBill.name` | `string` | Có | Sau khi `trim()`, độ dài `1..160` ký tự (ví dụ `"BHXH Cơ sở Hưng Phú"`). |
| `RecurringBill.category` | `enum` | Có | Chỉ nhận: `"utilities"` (*Điện/Nước*) \| `"internet"` (*Internet*) \| `"rent"` (*Thuê văn phòng*) \| `"insurance"` (*BHXH*) \| `"tax"` (*Thuế*) \| `"other"` (*Khác*). |
| `RecurringBill.billingMonth` | `string` | Có | Định dạng `"YYYY-MM"` (tự suy ra từ `dueDate.slice(0, 7)`). |
| `RecurringBill.startDate` | `string` | Có | Ngày bắt đầu hợp đồng / kỳ đầu tiên, ISO `"YYYY-MM-DD"`. |
| `RecurringBill.endDate` | `string \| null` | Có | Ngày kết thúc hợp đồng (`>= startDate`), hoặc `null` nếu không có hạn kết thúc (điện, nước, BHXH). |
| `RecurringBill.dueDay` | `number` | Có | Ngày nhắc đóng mỗi kỳ, số nguyên `1..31` (tự kẹp theo số ngày cuối tháng). |
| `RecurringBill.dueDate` | `string` | Có | Hạn đóng của riêng kỳ hiện tại, ISO `"YYYY-MM-DD"`. |
| `RecurringBill.recurrence` | `enum` | Có | Chỉ nhận: `"monthly"` (*Hàng tháng*) \| `"quarterly"` (*Hàng quý*) \| `"yearly"` (*Hàng năm*) \| `"one_time"` (*Một lần*). |
| `RecurringBill.amount` | `number` | Có | Số tiền thực đóng, số nguyên hữu hạn `>= 0` (VND). *(Tương thích ngược đọc `actualAmount ?? expectedAmount` từ dữ liệu cũ).* |
| `RecurringBill.status` | `enum` | Có | Chỉ nhận: `"unpaid"` (*Chưa đóng*) \| `"paid"` (*Đã đóng*). |
| `RecurringBill.paidAt` | `string \| null` | Có | `null` khi `unpaid`; ISO-8601 datetime khi `paid`. |
| `RecurringBill.provider` | `string` | Không | Độ dài tối đa `120` ký tự (ví dụ `"BHXH Quận 8"`). |
| `RecurringBill.notes` | `string` | Không | Độ dài tối đa `500` ký tự; mặc định `""`. |
| `RecurringBill.createdAt` | `string` | Có | ISO-8601 datetime. |
| `RecurringBill.updatedAt` | `string` | Có | ISO-8601 datetime. |

### Computed Due State (`getBillDueState(bill, todayIso, dueSoonDays = 5)`)
- Nếu `status === "paid"`: `"paid"` (*Đã đóng*).
- Nếu `status === "unpaid"` và `dueDate < todayIso`: `"overdue"` (*Quá hạn* — đỏ đất).
- Nếu `status === "unpaid"` và `0 <= diffDays(dueDate, todayIso) <= dueSoonDays`: `"due_soon"` (*Sắp đến hạn* — hổ phách).
- Còn lại (`diffDays > dueSoonDays`): `"upcoming"` (*Bình thường*).

### State Transition & Auto-Recurrence (`RecurringBill.status`)
- `unpaid` -> `paid`: set `paidAt = new Date().toISOString()`, `updatedAt = now`. Nếu `recurrence !== "one_time"`, tính `nextDueDate = computeNextDueDate(dueDate, recurrence, dueDay)`; nếu `!endDate || nextDueDate <= endDate` và chưa có bản ghi trùng `(seriesId, nextDueDate)` thì tự tạo ngay kỳ tiếp theo ở trạng thái `unpaid`.
- `paid` -> `unpaid`: set `paidAt = null`, `updatedAt = now`.

---

## 5. Quan hệ giữa các thực thể & KPI Tổng quan

Các thực thể trong MVP độc lập theo từng phân hệ để giữ schema phẳng, dễ ánh xạ 1-1 sang 3 sheet trên Google Sheets (`Schedules`, `Payroll`, `Bills`). Trang **Tổng quan** tổng hợp trực tiếp:
- **KPI 1 (Lịch & Công việc sắp tới)**: đếm `ScheduleItem` có `status === "pending"`; đếm phụ số mục có `date === today` hoặc `today <= date <= today + 7 ngày`.
- **KPI 2 (Tổng quỹ lương tháng hiện tại)**: tổng `netSalary` của `PayrollRecord` có `month === currentMonth`, kèm `paidCount / totalCount`.
- **KPI 3 (Hóa đơn định kỳ cần chú ý)**: đếm và tính tổng `expectedAmount` của `RecurringBill` có `dueState ∈ {"overdue", "due_soon"}`.
