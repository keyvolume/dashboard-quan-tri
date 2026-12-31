/**
 * Bộ dữ liệu mẫu chuẩn KeyVolume Group (ngày động quanh ngày hiện tại)
 */
import { APP_NAME, SCHEMA_VERSION } from '../config.js';

function pad2(num) {
  return String(num).padStart(2, '0');
}

function formatIsoDate(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())}`;
}

function addDays(baseDate, offsetDays) {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  copy.setDate(copy.getDate() + offsetDays);
  return formatIsoDate(copy);
}

function formatMonth(dateObj) {
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}`;
}

/**
 * Tạo BackupPayload mẫu đầy đủ 3 phân hệ.
 * @param {Date} [referenceDate]
 */
export function createSeedPayload(referenceDate = new Date()) {
  const nowIso = referenceDate.toISOString();
  const currentMonth = formatMonth(referenceDate);

  const schedules = [
    {
      id: 'sch-001',
      title: 'Dạy lớp KeyVolume Pro — Buổi 4 (Quản trị dòng tiền)',
      category: 'teaching',
      date: addDays(referenceDate, 0),
      startTime: '18:30',
      endTime: '20:30',
      assignee: 'Bùi Trọng Đức',
      location: 'Phòng 01 — Cơ sở Hưng Phú',
      notes: 'Chuẩn bị file mẫu Excel thực hành và bài tập cuối buổi.',
      status: 'pending',
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sch-002',
      title: 'Đối soát công nợ học viên khóa Q4',
      category: 'task',
      date: addDays(referenceDate, 1),
      startTime: '09:30',
      endTime: '11:30',
      assignee: 'Nguyễn Minh Anh',
      location: 'Văn phòng điều hành',
      notes: 'Tổng hợp các khoản chưa đóng trước khi gửi nhắc lịch.',
      status: 'pending',
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sch-003',
      title: 'Họp giao ban tuần — KeyVolume Group',
      category: 'meeting',
      date: addDays(referenceDate, 2),
      startTime: '14:00',
      endTime: '15:30',
      assignee: 'Ban điều hành',
      location: 'Phòng họp Hưng Phú',
      notes: 'Chốt lịch khai giảng tháng mới và rà soát chi phí định kỳ.',
      status: 'pending',
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sch-004',
      title: 'Dạy lớp Thực chiến Excel & Dashboard — Buổi 2',
      category: 'teaching',
      date: addDays(referenceDate, 4),
      startTime: '19:00',
      endTime: '21:00',
      assignee: 'Trần Quốc Huy',
      location: 'Online (Zoom nội bộ)',
      notes: 'Gửi link lớp trước 30 phút.',
      status: 'pending',
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sch-005',
      title: 'Kiểm tra hồ sơ BHXH Cơ sở Hưng Phú',
      category: 'task',
      date: addDays(referenceDate, 5),
      startTime: '10:00',
      endTime: '11:00',
      assignee: 'Lê Thu Trang',
      location: 'Bộ phận Kế toán',
      notes: 'Đối chiếu danh sách tăng/giảm nhân sự tháng này.',
      status: 'pending',
      completedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sch-006',
      title: 'Họp tổng kết chất lượng lớp tháng trước',
      category: 'meeting',
      date: addDays(referenceDate, -2),
      startTime: '16:00',
      endTime: '17:00',
      assignee: 'Bùi Trọng Đức',
      location: 'Phòng 02 — Cơ sở Hưng Phú',
      notes: 'Đã gửi biên bản vào nhóm nội bộ.',
      status: 'completed',
      completedAt: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const payroll = [
    {
      id: 'pay-001',
      month: currentMonth,
      employeeCode: 'KV-001',
      employeeName: 'Nguyễn Minh Anh',
      role: 'Điều phối đào tạo',
      baseSalary: 12000000,
      allowance: 1500000,
      bonus: 1000000,
      deduction: 500000,
      netSalary: 14000000,
      status: 'paid',
      paidAt: nowIso,
      notes: 'Thưởng hoàn thành KPI tuyển sinh tháng.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pay-002',
      month: currentMonth,
      employeeCode: 'KV-002',
      employeeName: 'Trần Quốc Huy',
      role: 'Giảng viên chính',
      baseSalary: 16000000,
      allowance: 2000000,
      bonus: 2500000,
      deduction: 800000,
      netSalary: 19700000,
      status: 'unpaid',
      paidAt: null,
      notes: 'Phụ cấp đứng lớp buổi tối.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pay-003',
      month: currentMonth,
      employeeCode: 'KV-003',
      employeeName: 'Lê Thu Trang',
      role: 'Kế toán nội bộ',
      baseSalary: 11000000,
      allowance: 1200000,
      bonus: 500000,
      deduction: 300000,
      netSalary: 12400000,
      status: 'paid',
      paidAt: nowIso,
      notes: 'Thanh toán đợt 1.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pay-004',
      month: currentMonth,
      employeeCode: 'KV-004',
      employeeName: 'Phạm Hoàng Nam',
      role: 'Vận hành & Hỗ trợ lớp',
      baseSalary: 8500000,
      allowance: 800000,
      bonus: 600000,
      deduction: 0,
      netSalary: 9900000,
      status: 'unpaid',
      paidAt: null,
      notes: 'Hỗ trợ thiết bị & điểm danh.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'pay-005',
      month: currentMonth,
      employeeCode: 'KV-005',
      employeeName: 'Võ Ngọc Hân',
      role: 'Tư vấn học viên',
      baseSalary: 9500000,
      allowance: 1000000,
      bonus: 1800000,
      deduction: 200000,
      netSalary: 12100000,
      status: 'unpaid',
      paidAt: null,
      notes: 'Thưởng chốt học viên mới.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const bill1Due = addDays(referenceDate, -2);
  const bill2Due = addDays(referenceDate, 2);
  const bill3Due = addDays(referenceDate, 4);
  const bill4Due = addDays(referenceDate, 9);
  const bill5Due = addDays(referenceDate, -5);
  const bill6Due = addDays(referenceDate, 14);
  const bill1End = formatIsoDate(
    new Date(referenceDate.getFullYear() + 2, referenceDate.getMonth(), referenceDate.getDate())
  );

  const bills = [
    {
      id: 'bill-001',
      seriesId: 'series-rent-hung-phu',
      name: 'Thuê văn phòng Cơ sở Hưng Phú',
      category: 'rent',
      billingMonth: bill1Due.slice(0, 7),
      startDate: bill1Due,
      endDate: bill1End,
      dueDay: Number(bill1Due.slice(8, 10)),
      dueDate: bill1Due,
      recurrence: 'monthly',
      amount: 18000000,
      status: 'unpaid',
      paidAt: null,
      provider: 'Chủ mặt bằng Hưng Phú',
      notes: 'Chuyển khoản theo hợp đồng thuê hàng tháng.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bill-002',
      seriesId: 'series-bhxh-hung-phu',
      name: 'BHXH Cơ sở Hưng Phú',
      category: 'insurance',
      billingMonth: bill2Due.slice(0, 7),
      startDate: bill2Due,
      endDate: null,
      dueDay: Number(bill2Due.slice(8, 10)),
      dueDate: bill2Due,
      recurrence: 'monthly',
      amount: 6800000,
      status: 'unpaid',
      paidAt: null,
      provider: 'BHXH Quận 8',
      notes: 'Đóng đúng hạn hàng tháng để tránh lãi chậm nộp.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bill-003',
      seriesId: 'series-elec-hung-phu',
      name: 'Tiền điện Cơ sở Hưng Phú',
      category: 'utilities',
      billingMonth: bill3Due.slice(0, 7),
      startDate: bill3Due,
      endDate: null,
      dueDay: Number(bill3Due.slice(8, 10)),
      dueDate: bill3Due,
      recurrence: 'monthly',
      amount: 3200000,
      status: 'unpaid',
      paidAt: null,
      provider: 'EVN HCMC',
      notes: 'Mã khách hàng kiểm tra trên hóa đơn điện tử.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bill-004',
      seriesId: 'series-water-hung-phu',
      name: 'Tiền nước sinh hoạt',
      category: 'utilities',
      billingMonth: bill4Due.slice(0, 7),
      startDate: bill4Due,
      endDate: null,
      dueDay: Number(bill4Due.slice(8, 10)),
      dueDate: bill4Due,
      recurrence: 'monthly',
      amount: 450000,
      status: 'unpaid',
      paidAt: null,
      provider: 'SAWACO',
      notes: 'Thanh toán định kỳ giữa tháng.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bill-005',
      seriesId: 'series-internet-vp',
      name: 'Internet cáp quang văn phòng',
      category: 'internet',
      billingMonth: bill5Due.slice(0, 7),
      startDate: bill5Due,
      endDate: null,
      dueDay: Number(bill5Due.slice(8, 10)),
      dueDate: bill5Due,
      recurrence: 'monthly',
      amount: 550000,
      status: 'paid',
      paidAt: nowIso,
      provider: 'Viettel Business',
      notes: 'Đã thanh toán qua banking công ty.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'bill-006',
      seriesId: 'series-tax-monthly',
      name: 'Thuế GTGT & TNCN tạm tính',
      category: 'tax',
      billingMonth: bill6Due.slice(0, 7),
      startDate: bill6Due,
      endDate: null,
      dueDay: Number(bill6Due.slice(8, 10)),
      dueDate: bill6Due,
      recurrence: 'monthly',
      amount: 4500000,
      status: 'unpaid',
      paidAt: null,
      provider: 'Chi cục Thuế khu vực',
      notes: 'Kế toán kiểm tra tờ khai trước khi nộp.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    appName: APP_NAME,
    exportedAt: nowIso,
    data: {
      schedules,
      payroll,
      bills,
    },
  };
}
