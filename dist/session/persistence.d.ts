import type { BiometricLockPreferences, NormalizedAuthUser, PersistedAuthSnapshot, StorageAdapter } from '../types';
export interface PersistedAuthLinkState {
    awaitingLink: boolean;
    lastProcessedFingerprint: string | null;
}
export declare const DEFAULT_PERSISTED_AUTH_LINK_STATE: PersistedAuthLinkState;
export declare function createSessionPersistence<TSession, TUser extends NormalizedAuthUser>(storage: StorageAdapter, storageKey: string): {
    readSnapshot(): Promise<PersistedAuthSnapshot<TSession, TUser> | null>;
    writeSnapshot(snapshot: PersistedAuthSnapshot<TSession, TUser>): Promise<void>;
    clearSnapshot(): Promise<void>;
    readBiometricPreferences(): Promise<BiometricLockPreferences | null>;
    writeBiometricPreferences(preferences: BiometricLockPreferences): Promise<void>;
    readAuthLinkState(): Promise<PersistedAuthLinkState>;
    writeAuthLinkState(linkState: PersistedAuthLinkState): Promise<void>;
};
//# sourceMappingURL=persistence.d.ts.map