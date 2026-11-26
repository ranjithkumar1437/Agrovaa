const DB_NAME = 'mandimitra-offline-db';
const DB_VERSION = 1;
const STORE_NAMES = ['kv', 'history', 'mandiCache', 'mspCache'] as const;
export type StoreName = (typeof STORE_NAMES)[number];

let openPromise: Promise<IDBDatabase | null> | null = null;

export function resetIdbConnectionForTests(): void {
  openPromise = null;
}

function getIndexedDbFactory(): IDBFactory | null {
  if (typeof window === 'undefined') return null;
  return window.indexedDB ?? null;
}

export function openMandiDb(): Promise<IDBDatabase | null> {
  const factory = getIndexedDbFactory();
  if (!factory) return Promise.resolve(null);
  if (openPromise) return openPromise;

  openPromise = new Promise((resolve) => {
    try {
      const req = factory.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORE_NAMES) {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name, { keyPath: 'key' });
          }
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return openPromise;
}

export async function idbGet<T>(store: StoreName, key: string): Promise<T | null> {
  const db = await openMandiDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => {
        const record = req.result as { key: string; value: T } | undefined;
        resolve(record ? record.value : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbSet<T>(store: StoreName, key: string, value: T): Promise<boolean> {
  const db = await openMandiDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put({ key, value });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbClearAllStores(): Promise<void> {
  const db = await openMandiDb();
  if (!db) return;

  await Promise.all(
    STORE_NAMES.map(
      (store) =>
        new Promise<void>((resolve) => {
          try {
            const tx = db.transaction(store, 'readwrite');
            tx.objectStore(store).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch {
            resolve();
          }
        })
    )
  );
}
