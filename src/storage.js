const DB_NAME = 'art-workshop-db';
const DB_VERSION = 1;
const STORE = 'artworks';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('studio', 'studio', { unique: false });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(mode, callback) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let result;
    try {
      result = callback(store);
    } catch (error) {
      reject(error);
    }
    tx.oncomplete = () => {
      db.close();
      resolve(result?.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error('عملیات ذخیره‌سازی متوقف شد.'));
    };
  });
}

export const artworkStore = {
  async all() {
    return transact('readonly', store => store.getAll());
  },
  async save(artwork) {
    return transact('readwrite', store => store.put(artwork));
  },
  async remove(id) {
    return transact('readwrite', store => store.delete(id));
  },
  async get(id) {
    return transact('readonly', store => store.get(id));
  }
};