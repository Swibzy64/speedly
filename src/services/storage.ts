import type { SpeedTestServer } from '../types/server';
import type { UserSettings } from '../types/settings';
import type { SpeedTestResult } from '../types/speedtest';

const DB_NAME = 'speedly-db';
const DB_VERSION = 1;
const STORE_RESULTS = 'results';

const LS_HISTORY_KEY = 'speedly.history.v1';
const LS_SETTINGS_KEY = 'speedly.settings.v1';
const LS_CUSTOM_SERVERS_KEY = 'speedly.customServers.v1';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  speedUnit: 'Mbps',
  autoSelectServer: true,
  preferredServerId: null,
  saveHistoryLocally: true,
  includeIspInHistory: false,
  enableAnimations: true,
  testDurationSeconds: 12,
  parallelStreams: 4,
  subscribedDownloadMbps: null,
  subscribedUploadMbps: null,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_RESULTS)) {
        const store = db.createObjectStore(STORE_RESULTS, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function readLocalStorageHistory(): SpeedTestResult[] {
  try {
    const raw = localStorage.getItem(LS_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SpeedTestResult[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStorageHistory(items: SpeedTestResult[]): void {
  try {
    localStorage.setItem(LS_HISTORY_KEY, JSON.stringify(items.slice(0, 200)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getAllHistory(): Promise<SpeedTestResult[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_RESULTS, 'readonly');
      const store = tx.objectStore(STORE_RESULTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as SpeedTestResult[]).sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readLocalStorageHistory().sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  }
}

export async function saveHistoryResult(result: SpeedTestResult): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RESULTS, 'readwrite');
      tx.objectStore(STORE_RESULTS).put(result);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = readLocalStorageHistory().filter((r) => r.id !== result.id);
    writeLocalStorageHistory([result, ...existing]);
  }
}

export async function deleteHistoryResult(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RESULTS, 'readwrite');
      tx.objectStore(STORE_RESULTS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = readLocalStorageHistory().filter((r) => r.id !== id);
    writeLocalStorageHistory(existing);
  }
}

export async function clearAllHistory(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_RESULTS, 'readwrite');
      tx.objectStore(STORE_RESULTS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // fallback below
  }
  try {
    localStorage.removeItem(LS_HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadCustomServers(): SpeedTestServer[] {
  try {
    const raw = localStorage.getItem(LS_CUSTOM_SERVERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SpeedTestServer[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomServers(servers: SpeedTestServer[]): void {
  try {
    localStorage.setItem(LS_CUSTOM_SERVERS_KEY, JSON.stringify(servers));
  } catch {
    // ignore
  }
}
