/**
 * Phase 2 Adapter Skeleton: Google Sheets + Google Apps Script Web App
 * Xem chi tiết hợp đồng API tại specs/001-dashboard-quan-tri-mvp/contracts/store-contract.md
 */

export function createGoogleSheetsAdapter({ endpoint = '', token = '' } = {}) {
  function assertConfigured() {
    if (!endpoint) {
      throw new Error(
        'GoogleSheetsAdapter chưa được cấu hình endpoint. Hãy điền GOOGLE_SHEETS_CONFIG.endpoint trong js/config.js trước khi kích hoạt.'
      );
    }
  }

  async function postJson(body) {
    assertConfigured();
    // Dùng text/plain để tránh CORS preflight OPTIONS trên Google Apps Script Web App
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...body, token }),
    });
    if (!response.ok) {
      throw new Error(`Lỗi kết nối Google Sheets (HTTP ${response.status}).`);
    }
    const result = await response.json();
    if (!result || !result.ok) {
      throw new Error(result?.error || 'Google Apps Script trả về lỗi không xác định.');
    }
    return result;
  }

  return {
    name: 'googleSheets',

    async loadAll() {
      assertConfigured();
      const url = new URL(endpoint);
      url.searchParams.set('action', 'loadAll');
      if (token) url.searchParams.set('token', token);
      const response = await fetch(url.toString(), { method: 'GET' });
      if (!response.ok) {
        throw new Error(`Không thể tải dữ liệu từ Google Sheets (HTTP ${response.status}).`);
      }
      const result = await response.json();
      if (!result || !result.ok) {
        throw new Error(result?.error || 'Google Apps Script trả về lỗi khi tải dữ liệu.');
      }
      return result.payload || null;
    },

    async saveAll(payload) {
      await postJson({ action: 'saveAll', payload });
    },

    async saveCollection(collectionKey, items) {
      await postJson({ action: 'saveCollection', collection: collectionKey, items });
    },

    async clear() {
      await postJson({
        action: 'saveAll',
        payload: {
          schemaVersion: '1.0.0',
          data: { schedules: [], payroll: [], bills: [] },
        },
      });
    },
  };
}
