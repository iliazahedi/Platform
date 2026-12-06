export interface ProjectLibraryRecord {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  payload: string;
  templateName: string;
  photoCount: number;
  previewSrc?: string;
}

const DB_NAME = 'poster-studio-library';
const DB_VERSION = 1;
const STORE_NAME = 'projects';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('ذخیره‌سازی پیشرفته در این مرورگر پشتیبانی نمی‌شود.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('باز کردن پایگاه داده ناموفق بود.'));
    request.onblocked = () => reject(new Error('پایگاه داده توسط تب دیگری قفل شده است.'));
  });
}

export async function listProjects(): Promise<ProjectLibraryRecord[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => {
        const records = (request.result as ProjectLibraryRecord[]).sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        );
        resolve(records);
      };
      request.onerror = () => reject(request.error ?? new Error('خواندن پروژه‌ها ناموفق بود.'));
    });
  } finally {
    db.close();
  }
}

export async function putProject(record: ProjectLibraryRecord): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('ذخیره پروژه ناموفق بود.'));
      tx.onabort = () => reject(tx.error ?? new Error('ذخیره پروژه لغو شد.'));
    });
  } finally {
    db.close();
  }
}

export async function removeProject(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('حذف پروژه ناموفق بود.'));
    });
  } finally {
    db.close();
  }
}
