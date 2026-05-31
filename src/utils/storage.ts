import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface StorageCapabilities {
  kind: 'asyncStorageNative' | 'webLocalStorage' | 'memoryFallback';
  isPersistent: boolean;
}

export const STORAGE_KEYS = {
  saveStore: 'liga_endesa_manager:save_store:v1',
} as const;

const memoryStorage = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isWebPlatform(): boolean {
  return Platform.OS === 'web';
}

function canUseAsyncStorage(): boolean {
  return !isWebPlatform() && Boolean(AsyncStorage);
}

export function getStorageCapabilities(): StorageCapabilities {
  if (isWebPlatform()) {
    const webStorage = getWebStorage();
    if (webStorage) {
      return {
        kind: 'webLocalStorage',
        isPersistent: true,
      };
    }
  }

  if (canUseAsyncStorage()) {
    return {
      kind: 'asyncStorageNative',
      isPersistent: true,
    };
  }

  return {
    kind: 'memoryFallback',
    isPersistent: false,
  };
}

export const storageAdapter: StorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    if (isWebPlatform()) {
      const webStorage = getWebStorage();
      if (webStorage) {
        return webStorage.getItem(key);
      }
    }

    if (canUseAsyncStorage()) {
      try {
        return await AsyncStorage.getItem(key);
      } catch {
        return memoryStorage.get(key) ?? null;
      }
    }

    return memoryStorage.get(key) ?? null;
  },
  async setItem(key: string, value: string): Promise<void> {
    if (isWebPlatform()) {
      const webStorage = getWebStorage();
      if (webStorage) {
        webStorage.setItem(key, value);
        return;
      }
    }

    if (canUseAsyncStorage()) {
      try {
        await AsyncStorage.setItem(key, value);
        return;
      } catch {
        memoryStorage.set(key, value);
        return;
      }
    }

    memoryStorage.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    if (isWebPlatform()) {
      const webStorage = getWebStorage();
      if (webStorage) {
        webStorage.removeItem(key);
        return;
      }
    }

    if (canUseAsyncStorage()) {
      try {
        await AsyncStorage.removeItem(key);
        return;
      } catch {
        memoryStorage.delete(key);
        return;
      }
    }

    memoryStorage.delete(key);
  },
};

export async function readJson<T>(key: string): Promise<T | null> {
  try {
    const value = await storageAdapter.getItem(key);
    if (!value) {
      return null;
    }
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function writeJson(key: string, value: unknown): Promise<boolean> {
  try {
    await storageAdapter.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export async function removeStoredValue(key: string): Promise<boolean> {
  try {
    await storageAdapter.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
