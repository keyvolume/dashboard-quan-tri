/**
 * Phase 1 Adapter: localStorage (bọc Promise để giữ hợp đồng async cho Phase 2)
 */
import { APP_NAME, SCHEMA_VERSION, STORAGE_KEY } from '../../config.js';

export function createLocalStorageAdapter(storageKey = STORAGE_KEY) {
  function getStorage() {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
    throw new Error('Môi trường hiện tại không hỗ trợ localStorage.');
  }

  return {
    name: 'localStorage',

    async loadAll() {
      const storage = getStorage();
      const raw = storage.getItem(storageKey);
      if (raw === null) return null;
      try {
        return JSON.parse(raw);
      } catch (err) {
        throw new Error(`Dữ liệu trong localStorage bị lỗi cú pháp JSON: ${err.message}`);
      }
    },

    async saveAll(payload) {
      const storage = getStorage();
      storage.setItem(storageKey, JSON.stringify(payload));
    },

    async saveCollection(collectionKey, items) {
      const existing = await this.loadAll();
      const nextPayload = existing && typeof existing === 'object'
        ? {
            ...existing,
            exportedAt: new Date().toISOString(),
            data: {
              schedules: [],
              payroll: [],
              bills: [],
              ...(existing.data || {}),
              [collectionKey]: items,
            },
          }
        : {
            schemaVersion: SCHEMA_VERSION,
            appName: APP_NAME,
            exportedAt: new Date().toISOString(),
            data: {
              schedules: [],
              payroll: [],
              bills: [],
              [collectionKey]: items,
            },
          };
      await this.saveAll(nextPayload);
    },

    async clear() {
      const storage = getStorage();
      storage.removeItem(storageKey);
    },
  };
}
