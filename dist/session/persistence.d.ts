import type { BiometricLockPreferences, NormalizedAuthUser, PersistedAuthSnapshot, StorageAdapter } from '../types';
export declare function createSessionPersistence<TSession, TUser extends NormalizedAuthUser>(storage: StorageAdapter, storageKey: string): {
    readSnapshot(): Promise<PersistedAuthSnapshot<TSession, TUser> | null>;
    writeSnapshot(snapshot: PersistedAuthSnapshot<TSession, TUser>): Promise<void>;
    clearSnapshot(): Promise<void>;
    readBiometricPreferences(): Promise<BiometricLockPreferences | null>;
    writeBiometricPreferences(preferences: BiometricLockPreferences): Promise<void>;
};
//# sourceMappingURL=persistence.d.ts.map