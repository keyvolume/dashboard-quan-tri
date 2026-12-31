/**
 * Module Registry khai báo — thêm phân hệ mới chỉ cần import và đưa vào mảng MODULES.
 */
import { dashboardModule } from './dashboard.js?v=7';
import { scheduleModule } from './schedule.js';
import { payrollModule } from './payroll.js?v=7';
import { billsModule } from './bills.js?v=7';

export const MODULES = [
  dashboardModule,
  scheduleModule,
  payrollModule,
  billsModule,
].sort((a, b) => a.order - b.order);
