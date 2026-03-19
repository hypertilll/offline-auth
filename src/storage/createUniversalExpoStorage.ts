import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { StorageAdapter } from '../types';
import {
  chunkStoredValue,
  createChunkMarker,
  parseChunkMarker,
} from './chunkedValue';
import { toSecureStoreKey } from './secureStoreKey';

const memoryStorage = new Map<string, string>();

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createChunkKey(baseKey: string, index: number): string {
  return `${baseKey}.__chunk_${index}`;
}

export function createUniversalExpoStorage(
  options?: {
    secureStoreOptions?: SecureStore.SecureStoreOptions;
  },
): StorageAdapter {
  const secureStoreOptions: SecureStore.SecureStoreOptions = {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    ...options?.secureStoreOptions,
  };

  const readNativeValue = async (key: string) => {
    const rootValue = await SecureStore.getItemAsync(key);
    const chunkCount = parseChunkMarker(rootValue);
    if (!chunkCount) {
      return rootValue;
    }

    const chunks = await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        SecureStore.getItemAsync(createChunkKey(key, index)),
      ),
    );

    if (chunks.some((chunk) => chunk === null)) {
      return null;
    }

    return chunks.join('');
  };

  const clearNativeChunks = async (key: string, chunkCount: number) => {
    await Promise.all(
      Array.from({ length: chunkCount }, (_, index) =>
        SecureStore.deleteItemAsync(createChunkKey(key, index)),
      ),
    );
  };

  const writeNativeValue = async (key: string, value: string) => {
    const existingValue = await SecureStore.getItemAsync(key);
    const existingChunkCount = parseChunkMarker(existingValue);
    if (existingChunkCount) {
      await clearNativeChunks(key, existingChunkCount);
    }

    const chunks = chunkStoredValue(value);
    if (chunks.length === 1) {
      await SecureStore.setItemAsync(key, value, secureStoreOptions);
      return;
    }

    await Promise.all(
      chunks.map((chunk, index) =>
        SecureStore.setItemAsync(
          createChunkKey(key, index),
          chunk,
          secureStoreOptions,
        ),
      ),
    );

    await SecureStore.setItemAsync(
      key,
      createChunkMarker(chunks.length),
      secureStoreOptions,
    );
  };

  const deleteNativeValue = async (key: string) => {
    const existingValue = await SecureStore.getItemAsync(key);
    const existingChunkCount = parseChunkMarker(existingValue);
    if (existingChunkCount) {
      await clearNativeChunks(key, existingChunkCount);
    }

    await SecureStore.deleteItemAsync(key);
  };

  return {
    isServer: false,

    async getItem(key) {
      if (Platform.OS === 'web') {
        const browserStorage = getBrowserStorage();
        if (browserStorage) {
          return browserStorage.getItem(key);
        }

        return memoryStorage.get(key) ?? null;
      }

      return readNativeValue(toSecureStoreKey(key));
    },

    async setItem(key, value) {
      if (Platform.OS === 'web') {
        const browserStorage = getBrowserStorage();
        if (browserStorage) {
          browserStorage.setItem(key, value);
          return;
        }

        memoryStorage.set(key, value);
        return;
      }

      await writeNativeValue(toSecureStoreKey(key), value);
    },

    async removeItem(key) {
      if (Platform.OS === 'web') {
        const browserStorage = getBrowserStorage();
        if (browserStorage) {
          browserStorage.removeItem(key);
          return;
        }

        memoryStorage.delete(key);
        return;
      }

      await deleteNativeValue(toSecureStoreKey(key));
    },
  };
}

export function createMemoryStorage(): StorageAdapter {
  return {
    isServer: false,

    async getItem(key) {
      return memoryStorage.get(key) ?? null;
    },

    async setItem(key, value) {
      memoryStorage.set(key, value);
    },

    async removeItem(key) {
      memoryStorage.delete(key);
    },
  };
}
