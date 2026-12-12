const DB_NAME = 'art-workshop-db';
const DB_VERSION = 2;
const STORE = 'artworks';

function openDatabase() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('مرورگر شما ذخیره‌سازی محلی را پشتیبانی نمی‌کند.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const store = db.objectStoreNames.contains(STORE)
        ? request.transaction.objectStore(STORE)
        : db.createObjectStore(STORE, { keyPath: 'id' });
      if (!store.indexNames.contains('studio')) store.createIndex('studio', 'studio', { unique: false });
      if (!store.indexNames.contains('updatedAt')) store.createIndex('updatedAt', 'updatedAt', { unique: false });
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error || new Error('بازکردن پایگاه داده ناموفق بود.'));
    request.onblocked = () => reject(new Error('پایگاه داده در برگهٔ دیگری باز است؛ آن برگه را ببند و دوباره تلاش کن.'));
  });
}
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function completeTransaction(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('خطا در ذخیره‌سازی.'));
    tx.onabort = () => reject(tx.error || new Error('عملیات ذخیره‌سازی لغو شد.'));
  });
}
export const artworkStore = {
  async all() {
    const db = await openDatabase();
    try { return await requestResult(db.transaction(STORE, 'readonly').objectStore(STORE).getAll()); }
    finally { db.close(); }
  },
  async get(id) {
    const db = await openDatabase();
    try { return await requestResult(db.transaction(STORE, 'readonly').objectStore(STORE).get(id)); }
    finally { db.close(); }
  },
  async save(record) {
    const db = await openDatabase();
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(record);
      await completeTransaction(tx);
      return record;
    } finally { db.close(); }
  },
  async remove(id) {
    const db = await openDatabase();
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(id);
      await completeTransaction(tx);
    } finally { db.close(); }
  },
  async saveMany(records) {
    const db = await openDatabase();
    try {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      records.forEach(record => store.put(record));
      await completeTransaction(tx);
    } finally { db.close(); }
  }
};
export function makeId() {
  return globalThis.crypto?.randomUUID?.() || 'art-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
export function makeRecord({ id, title, studio, data, thumbnail = null, createdAt = null }) {
  const now = new Date().toISOString();
  return { id: id || makeId(), title: (title || 'اثر بدون عنوان').trim().slice(0, 100), studio,
    createdAt: createdAt || now, updatedAt: now, thumbnail, documentVersion: 2, data };
}
