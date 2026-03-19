import * as SecureStore from 'expo-secure-store';
import type { StorageAdapter } from '../types';
export declare function createUniversalExpoStorage(options?: {
    secureStoreOptions?: SecureStore.SecureStoreOptions;
}): StorageAdapter;
export declare function createMemoryStorage(): StorageAdapter;
//# sourceMappingURL=createUniversalExpoStorage.d.ts.map