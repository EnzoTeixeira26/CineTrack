import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

const isNative = Capacitor.isNativePlatform();

const cache = new Map<string, string>();

let hydrated = false;


export const hydrate = async (): Promise<void> => {
  if (hydrated) return;

  try {
    if (isNative) {
      const { keys } = await Preferences.keys();
      for (const key of keys) {
        const { value } = await Preferences.get({ key });
        if (value !== null) cache.set(key, value);
      }

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || cache.has(key)) continue;
        const value = localStorage.getItem(key);
        if (value !== null) {
          cache.set(key, value);
          await Preferences.set({ key, value });
        }
      }
    } else {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const value = localStorage.getItem(key);
        if (value !== null) cache.set(key, value);
      }
    }
  } catch (err) {
    console.warn('[storage] hydrate falhou, usando fallback do localStorage', err);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const value = localStorage.getItem(key);
      if (value !== null) cache.set(key, value);
    }
  } finally {
    hydrated = true;
  }
};


export const getItem = (key: string): string | null => {
  return cache.has(key) ? (cache.get(key) as string) : null;
};


export const setItem = async (key: string, value: string): Promise<void> => {
  cache.set(key, value); // síncrono — crucial para o interceptor
  try { localStorage.setItem(key, value); } catch { /* modo privado / cota */ }
  if (isNative) {
    try { await Preferences.set({ key, value }); } catch { /* plugin indisponível */ }
  }
};

export const removeItem = async (key: string): Promise<void> => {
  cache.delete(key);
  try { localStorage.removeItem(key); } catch { /* noop */ }
  if (isNative) {
    try { await Preferences.remove({ key }); } catch { /* noop */ }
  }
};

export const isHydrated = (): boolean => hydrated;