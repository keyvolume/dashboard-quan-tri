/**
 * Entry point — DASHBOARD QUẢN TRỊ (KeyVolume Group)
 */
import { APP_SHORT_NAME, ORG_NAME } from './config.js';
import { createRouter } from './core/router.js';
import { store } from './data/store.js?v=7';
import { listBoardLessons, deleteBoardLesson, subscribeBoardLessons } from './data/boardLessons.js?v=9';
import { validateBackupPayload } from './data/validators.js?v=7';
import { MODULES } from './modules/registry.js?v=7';
import { getTodayIso } from './ui/formatters.js?v=7';
import { mountLayout } from './ui/layout.js?v=9';
import { confirmDialog } from './ui/modal.js';
import { showToast } from './ui/toast.js';

async function bootstrap() {
  const rootEl = document.getElementById('app');
  if (!rootEl) return;

  const initResult = await store.init();
  let router = null;
  let activeCleanup = null;

  function handleExportJson() {
    try {
      const payload = store.exportBackup();
      const jsonStr = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `keyvolume-dashboard-backup-${getTodayIso()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Đã xuất file sao lưu JSON thành công.', 'success');
    } catch (err) {
      showToast(`Không thể xuất file JSON: ${err.message}`, 'error', 5000);
    }
  }

  async function handleImportJsonFile(file) {
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error('File không phải cú pháp JSON hợp lệ.');
      }

      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        throw new Error(check.errors.slice(0, 3).join(' '));
      }

      const counts = check.value.data;
      const confirmed = await confirmDialog({
        title: 'Xác nhận nhập dữ liệu JSON',
        message: `Dữ liệu hiện tại sẽ được thay thế bằng bản sao lưu gồm: ${counts.schedules.length} lịch/công việc, ${counts.payroll.length} bản ghi lương, và ${counts.bills.length} hóa đơn định kỳ. Tiếp tục?`,
        confirmText: 'Nhập dữ liệu',
      });
      if (!confirmed) return;

      const imported = await store.importBackup(parsed);
      showToast(
        `Đã nhập thành công: ${imported.schedules} lịch, ${imported.payroll} lương, ${imported.bills} hóa đơn.`,
        'success',
        4500
      );
    } catch (err) {
      showToast(`Từ chối nhập file: ${err.message}`, 'error', 6000);
    }
  }

  async function handleResetSeed() {
    const confirmed = await confirmDialog({
      title: 'Khôi phục dữ liệu mẫu',
      message: 'Toàn bộ dữ liệu hiện tại sẽ được thay bằng bộ dữ liệu mẫu KeyVolume Group (có sẵn Lịch, Bảng lương và Hóa đơn gồm BHXH Cơ sở Hưng Phú). Bạn nên Xuất JSON trước nếu cần giữ lại dữ liệu cũ.',
      confirmText: 'Khôi phục mẫu',
      danger: true,
    });
    if (!confirmed) return;
    try {
      await store.resetSampleData();
      showToast('Đã khôi phục bộ dữ liệu mẫu KeyVolume Group.', 'success');
    } catch (err) {
      showToast(`Lỗi khi khôi phục mẫu: ${err.message}`, 'error');
    }
  }

  const layout = mountLayout(rootEl, {
    modules: MODULES,
    boardLessons: listBoardLessons(),
    onNavigate: (route) => router?.navigate(route),
    onExport: handleExportJson,
    onImportFile: handleImportJsonFile,
    onReset: handleResetSeed,
    onDeleteBoardLesson: async (id, title) => {
      const confirmed = await confirmDialog({
        title: 'Xóa bài phân tích đã lưu',
        message: `Bạn có chắc muốn xóa bài "${title}" khỏi danh sách đã lưu?`,
        confirmText: 'Xóa bài',
        danger: true,
      });
      if (!confirmed) return;
      const updated = await deleteBoardLesson(id);
      layout.renderBoardLessons(updated);
      showToast(`Đã xóa bài "${title}".`, 'success');
    },
  });

  subscribeBoardLessons((lessons) => {
    layout.renderBoardLessons(lessons);
  });

  router = createRouter({
    modules: MODULES,
    defaultRoute: 'dashboard',
    onRouteChange({ module, route, params }) {
      if (typeof activeCleanup === 'function') {
        activeCleanup();
        activeCleanup = null;
      }
      layout.setActiveRoute(route, module.shortLabel || module.label);
      document.title = `${module.label} — ${APP_SHORT_NAME} | ${ORG_NAME}`;
      layout.viewContainer.innerHTML = '';
      activeCleanup = module.mount(layout.viewContainer, { store, router, params }) || null;
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
  });

  router.start();

  if (initResult.recoveredFromError) {
    showToast(
      `Phát hiện dữ liệu cục bộ lỗi, đã tạm nạp dữ liệu mẫu. Chi tiết: ${initResult.message}`,
      'warning',
      6500
    );
  }
}

bootstrap().catch((err) => {
  console.error('Lỗi khởi động ứng dụng:', err);
  const root = document.getElementById('app');
  if (root) {
    root.innerHTML = `<div style="max-width:520px;margin:80px auto;padding:24px;background:#fff;border:1px solid #E5DEC9;border-radius:12px;color:#A63A32;">
      Không thể khởi tạo ứng dụng. Vui lòng mở Console để xem chi tiết lỗi.
    </div>`;
  }
});
