/**
 * Service layer đọc/xóa danh sách bài phân tích nến đã lưu (dùng chung origin với tools/vector-candle).
 * Tuân thủ Nguyên tắc II (constitution.md): UI không gọi trực tiếp localStorage hay IndexedDB.
 */
export const BOARD_LESSONS_INDEX_KEY = 'kv_board_lessons_index_v1';
const BOARD_LESSON_FALLBACK_PREFIX = 'kv_board_lesson_data_';
const IDB_NAME = 'KeyVolumeInfiniteBoardDB';
const IDB_STORE = 'kv_store';

function openBoardDB() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function deleteLessonFromIndexedDB(id) {
  const db = await openBoardDB();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(`lesson_${id}`);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      try { db.close(); } catch {}
      resolve();
    }
  });
}

export function listBoardLessons() {
  try {
    const raw = localStorage.getItem(BOARD_LESSONS_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === 'string' && item.id.trim() && typeof item.title === 'string' && item.title.trim())
      .map((item) => ({
        id: item.id,
        title: item.title,
        itemCount: Number(item.itemCount) || 0,
        showDemoCharts: Boolean(item.showDemoCharts),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
      }))
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  } catch {
    return [];
  }
}

export async function deleteBoardLesson(id) {
  if (!id || typeof id !== 'string') return listBoardLessons();
  try {
    const next = listBoardLessons().filter((item) => item.id !== id);
    localStorage.setItem(BOARD_LESSONS_INDEX_KEY, JSON.stringify(next));
  } catch {}
  try {
    localStorage.removeItem(`${BOARD_LESSON_FALLBACK_PREFIX}${id}`);
  } catch {}
  await deleteLessonFromIndexedDB(id);
  return listBoardLessons();
}

export function subscribeBoardLessons(callback) {
  if (typeof callback !== 'function') return () => {};
  const notify = () => callback(listBoardLessons());

  const onStorage = (event) => {
    if (event.key === BOARD_LESSONS_INDEX_KEY || event.key === null) {
      notify();
    }
  };
  const onFocus = () => notify();
  const onVisibility = () => {
    if (!document.hidden) notify();
  };

  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onVisibility);

  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
