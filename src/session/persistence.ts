import type {
  BiometricLockPreferences,
  NormalizedAuthUser,
  PersistedAuthSnapshot,
  StorageAdapter,
} from '../types';
import { joinSecureStoreKey } from '../storage/secureStoreKey';

const SNAPSHOT_SUFFIX = 'snapshot';
const BIOMETRIC_SUFFIX = 'biometric';
const LINKING_SUFFIX = 'linking';

export interface PersistedAuthLinkState {
  awaitingLink: boolean;
  lastProcessedFingerprint: string | null;
}

export const DEFAULT_PERSISTED_AUTH_LINK_STATE: PersistedAuthLinkState = {
  awaitingLink: false,
  lastProcessedFingerprint: null,
};

function buildKey(storageKey: string, suffix: string): string {
  return joinSecureStoreKey(storageKey, suffix);
}

async function readJson<T>(storage: StorageAdapter, key: string): Promise<T | null> {
  const value = await storage.getItem(key);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

async function writeJson<T>(storage: StorageAdapter, key: string, value: T): Promise<void> {
  await storage.setItem(key, JSON.stringify(value));
}

export function createSessionPersistence<
  TSession,
  TUser extends NormalizedAuthUser,
>(storage: StorageAdapter, storageKey: string) {
  const snapshotKey = buildKey(storageKey, SNAPSHOT_SUFFIX);
  const biometricKey = buildKey(storageKey, BIOMETRIC_SUFFIX);
  const linkingKey = buildKey(storageKey, LINKING_SUFFIX);

  return {
    async readSnapshot(): Promise<PersistedAuthSnapshot<TSession, TUser> | null> {
      return readJson<PersistedAuthSnapshot<TSession, TUser>>(storage, snapshotKey);
    },

    async writeSnapshot(snapshot: PersistedAuthSnapshot<TSession, TUser>): Promise<void> {
      await writeJson(storage, snapshotKey, snapshot);
    },

    async clearSnapshot(): Promise<void> {
      await storage.removeItem(snapshotKey);
    },

    async readBiometricPreferences(): Promise<BiometricLockPreferences | null> {
      return readJson<BiometricLockPreferences>(storage, biometricKey);
    },

    async writeBiometricPreferences(preferences: BiometricLockPreferences): Promise<void> {
      await writeJson(storage, biometricKey, preferences);
    },

    async readAuthLinkState(): Promise<PersistedAuthLinkState> {
      return (
        (await readJson<PersistedAuthLinkState>(storage, linkingKey)) ??
        DEFAULT_PERSISTED_AUTH_LINK_STATE
      );
    },

    async writeAuthLinkState(linkState: PersistedAuthLinkState): Promise<void> {
      await writeJson(storage, linkingKey, linkState);
    },
  };
}
