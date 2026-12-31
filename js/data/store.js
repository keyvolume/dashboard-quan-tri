/**
 * Async Store Service Layer — trung tâm quản lý dữ liệu duy nhất của ứng dụng.
 * UI modules CHỈ được phép đọc/ghi dữ liệu thông qua file này.
 */
import {
  ACTIVE_ADAPTER,
  APP_NAME,
  DUE_SOON_DAYS,
  GOOGLE_SHEETS_CONFIG,
  SCHEMA_VERSION,
} from '../config.js';
import { createLocalStorageAdapter } from './adapters/localStorageAdapter.js';
import { createGoogleSheetsAdapter } from './adapters/googleSheetsAdapter.js';
import { assertStorageAdapter } from './adapters/storageAdapter.js';
import { createSeedPayload } from './seed.js?v=6';
import {
  computeNetSalary,
  validateBackupPayload,
  validateBillRecord,
  validatePayrollRecord,
  validateScheduleItem,
} from './validators.js?v=6';
import {
  diffDays,
  getBillDueState,
  getCurrentMonth,
  getTodayIso,
  normalizeSearchText,
} from '../ui/formatters.js';

function generateId(prefix) {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

/**
 * Tính ngày đến hạn kế tiếp theo chu kỳ, kẹp ngày theo cuối tháng (vd 31 -> 28/29 ở tháng 2).
 * @param {string} currentDueDate - YYYY-MM-DD
 * @param {"monthly"|"quarterly"|"yearly"|"one_time"} recurrence
 * @param {number} [dueDay] - Ngày nhắc đóng mong muốn (1..31)
 * @returns {string|null} YYYY-MM-DD hoặc null nếu one_time
 */
export function computeNextDueDate(currentDueDate, recurrence, dueDay) {
  if (!currentDueDate || recurrence === 'one_time') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(currentDueDate);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1; // 0..11
  const currentDay = Number(match[3]);
  const targetDay = Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31 ? dueDay : currentDay;

  let monthAdd = 0;
  if (recurrence === 'monthly') monthAdd = 1;
  else if (recurrence === 'quarterly') monthAdd = 3;
  else if (recurrence === 'yearly') monthAdd = 12;
  else return null;

  const totalMonths = year * 12 + monthIdx + monthAdd;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonthIdx = totalMonths % 12;
  const daysInNextMonth = new Date(Date.UTC(nextYear, nextMonthIdx + 1, 0)).getUTCDate();
  const nextDay = Math.min(targetDay, daysInNextMonth);

  return `${nextYear}-${pad2(nextMonthIdx + 1)}-${pad2(nextDay)}`;
}

function makeClampedDate(year, monthIdx, dueDay) {
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  return `${year}-${pad2(monthIdx + 1)}-${pad2(Math.min(dueDay, daysInMonth))}`;
}

/**
 * Tự động suy ra Hạn đóng kỳ hiện tại dựa trên ngày hôm nay + thông số hợp đồng.
 * @returns {{ dueDate: string, contractExpired: boolean }}
 */
export function computeCurrentCycleDueDate({
  startDate,
  endDate = null,
  recurrence = 'monthly',
  dueDay,
  todayIso = getTodayIso(),
} = {}) {
  const safeToday = /^\d{4}-\d{2}-\d{2}$/.test(todayIso) ? todayIso : getTodayIso();
  const safeStart = /^\d{4}-\d{2}-\d{2}$/.test(startDate || '') ? startDate : safeToday;
  const safeEnd = /^\d{4}-\d{2}-\d{2}$/.test(endDate || '') ? endDate : null;

  if (recurrence === 'one_time') {
    return { dueDate: safeStart, contractExpired: false };
  }

  const parsedDueDay = Number(dueDay);
  const targetDay =
    Number.isInteger(parsedDueDay) && parsedDueDay >= 1 && parsedDueDay <= 31
      ? parsedDueDay
      : Number(safeStart.slice(8, 10));

  // 1. Mốc đầu tiên >= safeStart khớp targetDay
  const [sy, sm] = safeStart.split('-').map(Number);
  let firstDue = makeClampedDate(sy, sm - 1, targetDay);
  if (firstDue < safeStart) {
    firstDue = computeNextDueDate(firstDue, recurrence, targetDay);
  }

  // 2. Hợp đồng chưa tới kỳ đóng đầu tiên
  if (!firstDue || firstDue > safeToday) {
    return { dueDate: firstDue || safeStart, contractExpired: false };
  }

  // 3. Hợp đồng đã hết hạn -> lấy mốc cuối cùng <= safeEnd
  if (safeEnd && safeToday > safeEnd) {
    let cursor = firstDue;
    let lastValid = firstDue;
    for (let i = 0; i < 600; i += 1) {
      const next = computeNextDueDate(cursor, recurrence, targetDay);
      if (!next || next > safeEnd) break;
      lastValid = next;
      cursor = next;
    }
    return { dueDate: lastValid, contractExpired: true };
  }

  // 4. Hợp đồng đang hiệu lực
  if (recurrence === 'monthly') {
    const [ty, tm] = safeToday.split('-').map(Number);
    let candidate = makeClampedDate(ty, tm - 1, targetDay);
    if (candidate < firstDue) {
      candidate = firstDue;
    }
    if (safeEnd && candidate > safeEnd) {
      let cursor = firstDue;
      let lastValid = firstDue;
      for (let i = 0; i < 600; i += 1) {
        const next = computeNextDueDate(cursor, recurrence, targetDay);
        if (!next || next > safeEnd) break;
        lastValid = next;
        cursor = next;
      }
      return { dueDate: lastValid, contractExpired: false };
    }
    return { dueDate: candidate, contractExpired: false };
  }

  // quarterly / yearly: duyệt tìm mốc <= todayIso (ưu tiên mốc cùng tháng với todayIso nếu sắp tới)
  const todayMonth = safeToday.slice(0, 7);
  let cursor = firstDue;
  for (let i = 0; i < 600; i += 1) {
    const next = computeNextDueDate(cursor, recurrence, targetDay);
    if (!next || (safeEnd && next > safeEnd)) break;
    if (next <= safeToday) {
      cursor = next;
      continue;
    }
    if (next.slice(0, 7) === todayMonth) {
      return { dueDate: next, contractExpired: false };
    }
    break;
  }
  return { dueDate: cursor, contractExpired: false };
}

function resolveDefaultAdapter() {
  if (ACTIVE_ADAPTER === 'googleSheets') {
    return createGoogleSheetsAdapter(GOOGLE_SHEETS_CONFIG);
  }
  return createLocalStorageAdapter();
}

export function createStore(customAdapter) {
  const adapter = assertStorageAdapter(customAdapter || resolveDefaultAdapter());
  const listeners = new Set();

  let state = {
    schedules: [],
    payroll: [],
    bills: [],
    meta: {
      schemaVersion: SCHEMA_VERSION,
      appName: APP_NAME,
      updatedAt: null,
      adapterName: adapter.name,
      initialized: false,
      recoveredFromError: false,
    },
  };

  function emit() {
    const snapshot = getState();
    for (const listener of listeners) {
      listener(snapshot);
    }
  }

  function buildPayload(dataObj = state) {
    return {
      schemaVersion: SCHEMA_VERSION,
      appName: APP_NAME,
      exportedAt: new Date().toISOString(),
      data: {
        schedules: clone(dataObj.schedules),
        payroll: clone(dataObj.payroll),
        bills: clone(dataObj.bills),
      },
    };
  }

  function getState() {
    return {
      schedules: clone(state.schedules),
      payroll: clone(state.payroll),
      bills: clone(state.bills),
      meta: { ...state.meta },
    };
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  async function init() {
    let recoveredFromError = false;
    try {
      const loaded = await adapter.loadAll();
      if (loaded === null) {
        const seed = createSeedPayload();
        await adapter.saveAll(seed);
        state = {
          schedules: clone(seed.data.schedules),
          payroll: clone(seed.data.payroll),
          bills: clone(seed.data.bills),
          meta: {
            ...state.meta,
            updatedAt: seed.exportedAt,
            initialized: true,
            recoveredFromError: false,
          },
        };
      } else {
        const validation = validateBackupPayload(loaded);
        if (!validation.valid) {
          throw new Error(validation.errors.slice(0, 3).join(' '));
        }
        state = {
          schedules: clone(validation.value.data.schedules),
          payroll: clone(validation.value.data.payroll),
          bills: clone(validation.value.data.bills),
          meta: {
            ...state.meta,
            updatedAt: validation.value.exportedAt,
            initialized: true,
            recoveredFromError: false,
          },
        };
      }
    } catch (err) {
      recoveredFromError = true;
      const seed = createSeedPayload();
      state = {
        schedules: clone(seed.data.schedules),
        payroll: clone(seed.data.payroll),
        bills: clone(seed.data.bills),
        meta: {
          ...state.meta,
          updatedAt: seed.exportedAt,
          initialized: true,
          recoveredFromError: true,
          recoveryMessage: err.message,
        },
      };
    }
    emit();
    return {
      recoveredFromError,
      source: adapter.name,
      message: state.meta.recoveryMessage || '',
    };
  }

  // ---------------- SCHEDULES ----------------
  function sortSchedules(items) {
    return [...items].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const tA = a.startTime || '99:99';
      const tB = b.startTime || '99:99';
      if (tA !== tB) return tA.localeCompare(tB);
      return a.title.localeCompare(b.title, 'vi');
    });
  }

  function listSchedules(filters = {}) {
    const { category = 'all', status = 'all', query = '' } = filters;
    const q = normalizeSearchText(query);
    const filtered = state.schedules.filter((item) => {
      if (category && category !== 'all' && item.category !== category) return false;
      if (status && status !== 'all' && item.status !== status) return false;
      if (q) {
        const hay = normalizeSearchText(`${item.title} ${item.assignee} ${item.location} ${item.notes}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortSchedules(filtered).map(clone);
  }

  async function addSchedule(input) {
    const nowIso = new Date().toISOString();
    const candidate = {
      ...input,
      id: generateId('sch'),
      status: input.status || 'pending',
      completedAt: input.status === 'completed' ? nowIso : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const res = validateScheduleItem(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.schedules, res.value];
    await adapter.saveCollection('schedules', next);
    state.schedules = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function updateSchedule(id, patch) {
    const idx = state.schedules.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error('Không tìm thấy mục lịch cần sửa.');
    const existing = state.schedules[idx];
    const nowIso = new Date().toISOString();
    const nextStatus = patch.status ?? existing.status;
    const completedAt =
      nextStatus === 'completed'
        ? existing.completedAt || nowIso
        : null;
    const candidate = {
      ...existing,
      ...patch,
      id: existing.id,
      status: nextStatus,
      completedAt,
      createdAt: existing.createdAt,
      updatedAt: nowIso,
    };
    const res = validateScheduleItem(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.schedules];
    next[idx] = res.value;
    await adapter.saveCollection('schedules', next);
    state.schedules = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function deleteSchedule(id) {
    const next = state.schedules.filter((item) => item.id !== id);
    if (next.length === state.schedules.length) return false;
    await adapter.saveCollection('schedules', next);
    state.schedules = next;
    state.meta.updatedAt = new Date().toISOString();
    emit();
    return true;
  }

  async function toggleScheduleStatus(id) {
    const existing = state.schedules.find((item) => item.id === id);
    if (!existing) throw new Error('Không tìm thấy mục lịch.');
    const nextStatus = existing.status === 'completed' ? 'pending' : 'completed';
    return updateSchedule(id, { status: nextStatus });
  }

  // ---------------- PAYROLL ----------------
  function listPayroll(filters = {}) {
    const { month = '', status = 'all', query = '' } = filters;
    const q = normalizeSearchText(query);
    return state.payroll
      .filter((item) => {
        if (month && item.month !== month) return false;
        if (status && status !== 'all' && item.status !== status) return false;
        if (q) {
          const hay = normalizeSearchText(`${item.employeeCode} ${item.employeeName} ${item.role} ${item.department || ''} ${item.notes}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.employeeName.localeCompare(b.employeeName, 'vi'))
      .map(clone);
  }

  function getPayrollSummary(month = getCurrentMonth()) {
    const items = state.payroll.filter((item) => item.month === month);
    let totalFund = 0;
    let paidTotal = 0;
    let unpaidTotal = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    for (const rec of items) {
      const net = computeNetSalary(rec);
      totalFund += net;
      if (rec.status === 'paid') {
        paidTotal += net;
        paidCount += 1;
      } else {
        unpaidTotal += net;
        unpaidCount += 1;
      }
    }

    return {
      month,
      totalFund,
      paidTotal,
      unpaidTotal,
      paidCount,
      unpaidCount,
      totalCount: items.length,
    };
  }

  async function addPayroll(input) {
    const nowIso = new Date().toISOString();
    const candidate = {
      ...input,
      id: generateId('pay'),
      status: input.status || 'unpaid',
      paidAt: input.status === 'paid' ? nowIso : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const res = validatePayrollRecord(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.payroll, res.value];
    await adapter.saveCollection('payroll', next);
    state.payroll = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function updatePayroll(id, patch) {
    const idx = state.payroll.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error('Không tìm thấy bản ghi lương.');
    const existing = state.payroll[idx];
    const nowIso = new Date().toISOString();
    const nextStatus = patch.status ?? existing.status;
    const paidAt = nextStatus === 'paid' ? existing.paidAt || nowIso : null;
    const candidate = {
      ...existing,
      ...patch,
      id: existing.id,
      status: nextStatus,
      paidAt,
      createdAt: existing.createdAt,
      updatedAt: nowIso,
    };
    const res = validatePayrollRecord(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.payroll];
    next[idx] = res.value;
    await adapter.saveCollection('payroll', next);
    state.payroll = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function deletePayroll(id) {
    const next = state.payroll.filter((item) => item.id !== id);
    if (next.length === state.payroll.length) return false;
    await adapter.saveCollection('payroll', next);
    state.payroll = next;
    state.meta.updatedAt = new Date().toISOString();
    emit();
    return true;
  }

  async function togglePayrollStatus(id) {
    const existing = state.payroll.find((item) => item.id === id);
    if (!existing) throw new Error('Không tìm thấy bản ghi lương.');
    const nextStatus = existing.status === 'paid' ? 'unpaid' : 'paid';
    return updatePayroll(id, { status: nextStatus });
  }

  // ---------------- BILLS ----------------
  function sortBills(items, todayIso = getTodayIso()) {
    const weight = (bill) => {
      const ds = getBillDueState(bill, todayIso, DUE_SOON_DAYS);
      if (ds === 'overdue') return 0;
      if (ds === 'due_soon') return 1;
      if (ds === 'upcoming') return 2;
      return 3;
    };
    return [...items].sort((a, b) => {
      const wA = weight(a);
      const wB = weight(b);
      if (wA !== wB) return wA - wB;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }

  function listBills(filters = {}) {
    const {
      category = 'all',
      status = 'all',
      billingMonth = '',
      query = '',
      todayIso = getTodayIso(),
      dueSoonDays = DUE_SOON_DAYS,
    } = filters;
    const q = normalizeSearchText(query);

    const filtered = state.bills.filter((item) => {
      if (billingMonth && item.billingMonth !== billingMonth) return false;
      if (category && category !== 'all' && item.category !== category) return false;
      if (status && status !== 'all') {
        if (status === 'attention') {
          const ds = getBillDueState(item, todayIso, dueSoonDays);
          if (ds !== 'overdue' && ds !== 'due_soon') return false;
        } else if (status === 'overdue' || status === 'due_soon' || status === 'upcoming') {
          const ds = getBillDueState(item, todayIso, dueSoonDays);
          if (ds !== status) return false;
        } else if (item.status !== status) {
          return false;
        }
      }
      if (q) {
        const hay = normalizeSearchText(`${item.name} ${item.provider} ${item.notes}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return sortBills(filtered, todayIso).map(clone);
  }

  function getBillsSummary(items = state.bills, todayIso = getTodayIso(), dueSoonDays = DUE_SOON_DAYS) {
    let totalAmount = 0;
    let paidTotal = 0;
    let unpaidTotal = 0;
    let overdueCount = 0;
    let dueSoonCount = 0;

    for (const bill of items) {
      const value = Number(bill.amount) || 0;
      totalAmount += value;
      if (bill.status === 'paid') {
        paidTotal += value;
      } else {
        unpaidTotal += value;
        const ds = getBillDueState(bill, todayIso, dueSoonDays);
        if (ds === 'overdue') overdueCount += 1;
        if (ds === 'due_soon') dueSoonCount += 1;
      }
    }

    return {
      totalAmount,
      paidTotal,
      unpaidTotal,
      overdueCount,
      dueSoonCount,
    };
  }

  async function addBill(input) {
    const nowIso = new Date().toISOString();
    const id = generateId('bill');
    const status = input.status || 'unpaid';
    const recurrence = input.recurrence || 'monthly';
    const startDate = input.startDate || input.dueDate || getTodayIso();
    const endDate = input.endDate || null;
    const dueDay =
      input.dueDay !== undefined && input.dueDay !== '' && input.dueDay !== null
        ? Number(input.dueDay)
        : /^\d{4}-\d{2}-\d{2}$/.test(startDate)
          ? Number(startDate.slice(8, 10))
          : 1;
    let dueDate = input.dueDate;
    if (!dueDate || input.autoDueDate === true) {
      dueDate = computeCurrentCycleDueDate({
        startDate,
        endDate,
        recurrence,
        dueDay,
      }).dueDate;
    }
    const billingMonth = input.billingMonth || (/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate.slice(0, 7) : getCurrentMonth());

    const candidate = {
      ...input,
      id,
      seriesId: input.seriesId || id,
      billingMonth,
      startDate,
      endDate,
      dueDay,
      dueDate,
      recurrence,
      status,
      paidAt: status === 'paid' ? nowIso : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const res = validateBillRecord(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.bills, res.value];
    await adapter.saveCollection('bills', next);
    state.bills = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function updateBill(id, patch) {
    const idx = state.bills.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error('Không tìm thấy hóa đơn cần sửa.');
    const existing = state.bills[idx];
    const nowIso = new Date().toISOString();
    const nextStatus = patch.status ?? existing.status;
    const nextDueDate = patch.dueDate !== undefined ? patch.dueDate : existing.dueDate;
    const nextBillingMonth =
      patch.billingMonth !== undefined && patch.billingMonth !== ''
        ? patch.billingMonth
        : /^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)
          ? nextDueDate.slice(0, 7)
          : existing.billingMonth;
    const paidAt = nextStatus === 'paid' ? existing.paidAt || nowIso : null;

    const candidate = {
      ...existing,
      ...patch,
      id: existing.id,
      seriesId: patch.seriesId || existing.seriesId || existing.id,
      dueDate: nextDueDate,
      billingMonth: nextBillingMonth,
      status: nextStatus,
      paidAt,
      createdAt: existing.createdAt,
      updatedAt: nowIso,
    };
    const res = validateBillRecord(candidate);
    if (!res.valid) throw new Error(res.errors.join(' '));
    const next = [...state.bills];
    next[idx] = res.value;
    await adapter.saveCollection('bills', next);
    state.bills = next;
    state.meta.updatedAt = nowIso;
    emit();
    return clone(res.value);
  }

  async function deleteBill(id) {
    const next = state.bills.filter((item) => item.id !== id);
    if (next.length === state.bills.length) return false;
    await adapter.saveCollection('bills', next);
    state.bills = next;
    state.meta.updatedAt = new Date().toISOString();
    emit();
    return true;
  }

  async function toggleBillStatus(id, options = {}) {
    const idx = state.bills.findIndex((item) => item.id === id);
    if (idx === -1) throw new Error('Không tìm thấy hóa đơn.');
    const existing = state.bills[idx];
    const nowIso = new Date().toISOString();
    const todayIso = options.todayIso || getTodayIso();
    const nextStatus = existing.status === 'paid' ? 'unpaid' : 'paid';

    if (nextStatus === 'paid') {
      const dueState = getBillDueState(existing, todayIso, DUE_SOON_DAYS);
      if (dueState === 'upcoming') {
        throw new Error(`Hóa đơn chưa tới hạn (còn hơn ${DUE_SOON_DAYS} ngày) nên chưa thể đánh dấu Đã đóng.`);
      }
    }

    const nextAmount =
      nextStatus === 'paid' && options.paidAmount !== undefined
        ? options.paidAmount
        : existing.amount;

    const updatedCandidate = {
      ...existing,
      amount: nextAmount,
      status: nextStatus,
      paidAt: nextStatus === 'paid' ? nowIso : null,
      updatedAt: nowIso,
    };
    const validatedUpdated = validateBillRecord(updatedCandidate);
    if (!validatedUpdated.valid) throw new Error(validatedUpdated.errors.join(' '));
    const updatedBill = validatedUpdated.value;

    const next = [...state.bills];
    next[idx] = updatedBill;

    let nextBillCreated = null;
    let contractCompleted = false;

    if (nextStatus === 'paid' && updatedBill.recurrence !== 'one_time') {
      const nextDueDate = computeNextDueDate(
        updatedBill.dueDate,
        updatedBill.recurrence,
        updatedBill.dueDay
      );
      if (nextDueDate) {
        if (updatedBill.endDate && nextDueDate > updatedBill.endDate) {
          contractCompleted = true;
        } else {
          const alreadyExists = next.some(
            (b) => b.seriesId === updatedBill.seriesId && b.dueDate === nextDueDate
          );
          if (!alreadyExists) {
            const nextCandidate = {
              id: generateId('bill'),
              seriesId: updatedBill.seriesId,
              name: updatedBill.name,
              category: updatedBill.category,
              billingMonth: nextDueDate.slice(0, 7),
              startDate: updatedBill.startDate,
              endDate: updatedBill.endDate,
              dueDay: updatedBill.dueDay,
              dueDate: nextDueDate,
              recurrence: updatedBill.recurrence,
              amount: updatedBill.category === 'utilities' ? null : updatedBill.amount,
              status: 'unpaid',
              paidAt: null,
              provider: updatedBill.provider,
              notes: updatedBill.notes,
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            const validatedNext = validateBillRecord(nextCandidate);
            if (validatedNext.valid) {
              next.push(validatedNext.value);
              nextBillCreated = validatedNext.value;
            }
          }
        }
      }
    }

    await adapter.saveCollection('bills', next);
    state.bills = next;
    state.meta.updatedAt = nowIso;
    emit();

    return {
      ...clone(updatedBill),
      _nextBillCreated: nextBillCreated ? clone(nextBillCreated) : null,
      _contractCompleted: contractCompleted,
    };
  }

  // ---------------- DASHBOARD SUMMARY ----------------
  function getDashboardSummary({
    month = getCurrentMonth(),
    todayIso = getTodayIso(),
    dueSoonDays = DUE_SOON_DAYS,
  } = {}) {
    const pendingSchedules = sortSchedules(
      state.schedules.filter((s) => s.status === 'pending')
    );
    const dueTodayCount = pendingSchedules.filter((s) => s.date === todayIso).length;
    const dueNext7DaysCount = pendingSchedules.filter((s) => {
      const d = diffDays(s.date, todayIso);
      return d >= 0 && d <= 7;
    }).length;

    const payrollSummary = getPayrollSummary(month);

    const unpaidBills = state.bills.filter((b) => b.status === 'unpaid');
    const overdueBills = unpaidBills.filter((b) => getBillDueState(b, todayIso, dueSoonDays) === 'overdue');
    const dueSoonBills = unpaidBills.filter((b) => getBillDueState(b, todayIso, dueSoonDays) === 'due_soon');
    const attentionBills = sortBills([...overdueBills, ...dueSoonBills], todayIso);
    const attentionAmount = attentionBills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);

    return {
      schedule: {
        pendingCount: pendingSchedules.length,
        dueTodayCount,
        dueNext7DaysCount,
        upcomingItems: pendingSchedules.slice(0, 5).map(clone),
      },
      payroll: payrollSummary,
      bills: {
        overdueCount: overdueBills.length,
        dueSoonCount: dueSoonBills.length,
        attentionCount: attentionBills.length,
        attentionAmount,
        attentionItems: attentionBills.slice(0, 5).map(clone),
      },
    };
  }

  // ---------------- BACKUP & RESET ----------------
  function exportBackup() {
    return buildPayload(state);
  }

  async function importBackup(rawPayload) {
    const validation = validateBackupPayload(rawPayload);
    if (!validation.valid) {
      throw new Error(validation.errors.slice(0, 4).join(' | '));
    }
    const cleanPayload = validation.value;
    await adapter.saveAll(cleanPayload);
    state = {
      schedules: clone(cleanPayload.data.schedules),
      payroll: clone(cleanPayload.data.payroll),
      bills: clone(cleanPayload.data.bills),
      meta: {
        ...state.meta,
        updatedAt: cleanPayload.exportedAt,
        recoveredFromError: false,
      },
    };
    emit();
    return {
      schedules: cleanPayload.data.schedules.length,
      payroll: cleanPayload.data.payroll.length,
      bills: cleanPayload.data.bills.length,
    };
  }

  async function resetSampleData() {
    const seed = createSeedPayload();
    await adapter.saveAll(seed);
    state = {
      schedules: clone(seed.data.schedules),
      payroll: clone(seed.data.payroll),
      bills: clone(seed.data.bills),
      meta: {
        ...state.meta,
        updatedAt: seed.exportedAt,
        recoveredFromError: false,
      },
    };
    emit();
    return clone(seed);
  }

  return {
    init,
    subscribe,
    getState,
    getDashboardSummary,
    listSchedules,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    toggleScheduleStatus,
    listPayroll,
    getPayrollSummary,
    addPayroll,
    updatePayroll,
    deletePayroll,
    togglePayrollStatus,
    listBills,
    getBillsSummary,
    computeCurrentCycleDueDate,
    addBill,
    updateBill,
    deleteBill,
    toggleBillStatus,
    exportBackup,
    importBackup,
    resetSampleData,
  };
}

export const store = createStore();
