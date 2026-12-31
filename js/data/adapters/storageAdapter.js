/**
 * StorageAdapter interface contract
 * Mọi adapter (localStorage, Google Sheets, Supabase) MUST triển khai 4 hàm async sau.
 */

export const REQUIRED_ADAPTER_METHODS = [
  'loadAll',
  'saveAll',
  'saveCollection',
  'clear',
];

/**
 * Kiểm tra đối tượng adapter có tuân thủ đủ hợp đồng hay không.
 * @param {object} adapter
 * @returns {object}
 */
export function assertStorageAdapter(adapter) {
  if (!adapter || typeof adapter !== 'object') {
    throw new Error('StorageAdapter phải là một object hợp lệ.');
  }
  for (const method of REQUIRED_ADAPTER_METHODS) {
    if (typeof adapter[method] !== 'function') {
      throw new Error(`StorageAdapter "${adapter.name || 'unknown'}" thiếu phương thức ${method}().`);
    }
  }
  return adapter;
}
