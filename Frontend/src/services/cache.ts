import { Storage, Drivers } from '@ionic/storage';

let storageInstance: Storage | null = null;

const getStorage = async (): Promise<Storage> => {
  if (!storageInstance) {
    storageInstance = new Storage({
      name: '__cinetrack_cache',
      driverOrder: [Drivers.IndexedDB, Drivers.LocalStorage],
    });
    await storageInstance.create();
  }
  return storageInstance;
};

const DEFAULT_TTL = 1000 * 60 * 60; // 1h

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  ttl: number;
}

export const cache = {
  async set<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL): Promise<void> {
    try {
      const storage = await getStorage();
      const entry: CacheEntry<T> = { value, timestamp: Date.now(), ttl: ttlMs };
      await storage.set(key, entry);
    } catch (err) {
      console.warn('[cache] set falhou', key, err);
    }
  },
    async clearByPrefix(prefix: string): Promise<void> {
    try {
      const storage = await getStorage();
      const keys = await storage.keys();
      for (const key of keys) {
        if (key.startsWith(prefix)) {
          await storage.remove(key);
        }
      }
    } catch (err) {
      console.warn('[cache] clearByPrefix falhou', err);
    }
  },

  async get<T>(key: string): Promise<{ value: T; isStale: boolean } | null> {
    try {
      const storage = await getStorage();
      const entry = (await storage.get(key)) as CacheEntry<T> | null;
      if (!entry) return null;
      return {
        value: entry.value,
        isStale: Date.now() - entry.timestamp > entry.ttl,
      };
    } catch (err) {
      console.warn('[cache] get falhou', key, err);
      return null;
    }
  },

  async remove(key: string): Promise<void> {
    try {
      const storage = await getStorage();
      await storage.remove(key);
    } catch (err) {
      console.warn('[cache] remove falhou', key, err);
    }
  },

  async clear(): Promise<void> {
    try {
      const storage = await getStorage();
      await storage.clear();
    } catch (err) {
      console.warn('[cache] clear falhou', err);
    }
  },
};