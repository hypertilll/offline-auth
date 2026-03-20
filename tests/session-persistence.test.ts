import assert from 'node:assert/strict';
import { test } from 'node:test';

import type {
  BiometricLockPreferences,
  NormalizedAuthUser,
  PersistedAuthSnapshot,
  StorageAdapter,
} from '../dist/types/index.js';

const { createSessionPersistence } =
  require('../dist/session/persistence.js') as typeof import('../dist/session/persistence.js');

type TestSession = {
  sessionId: string;
};

type TestUser = NormalizedAuthUser<{
  role?: string;
}>;

class MemoryStorage implements StorageAdapter {
  private readonly values = new Map<string, string>();

  async getItem(key: string): Promise<string | null> {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string): Promise<void> {
    this.values.set(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.values.delete(key);
  }
}

test('session persistence round-trips snapshots and biometric preferences', async () => {
  const storage = new MemoryStorage();
  const persistence = createSessionPersistence<TestSession, TestUser>(storage, 'hypertill.auth');
  const snapshot: PersistedAuthSnapshot<TestSession, TestUser> = {
    provider: 'supabase',
    session: { sessionId: 'session-1' },
    user: {
      id: 'user-1',
      email: 'owner@shop.com',
      phone: '+254700000000',
      displayName: 'Owner',
      userMetadata: {
        role: 'owner',
      },
      appMetadata: {},
    },
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expiresAt: 1_900_000_000,
    lastSyncedAt: 1_800_000_000,
  };
  const preferences: BiometricLockPreferences = {
    enabled: true,
    lockOnBackground: true,
    backgroundGracePeriodMs: 15_000,
    promptMessage: 'Unlock Hypertill',
    cancelLabel: 'Cancel',
  };

  await persistence.writeSnapshot(snapshot);
  await persistence.writeBiometricPreferences(preferences);
  await persistence.writeAuthLinkState({
    awaitingLink: true,
    lastProcessedFingerprint: 'auth_123',
  });

  assert.deepEqual(await persistence.readSnapshot(), snapshot);
  assert.deepEqual(await persistence.readBiometricPreferences(), preferences);
  assert.deepEqual(await persistence.readAuthLinkState(), {
    awaitingLink: true,
    lastProcessedFingerprint: 'auth_123',
  });
});

test('clearing the snapshot does not clear biometric preferences', async () => {
  const storage = new MemoryStorage();
  const persistence = createSessionPersistence<TestSession, TestUser>(storage, 'hypertill.auth');
  const preferences: BiometricLockPreferences = {
    enabled: true,
    lockOnBackground: false,
    backgroundGracePeriodMs: 0,
    promptMessage: 'Unlock',
  };

  await persistence.writeSnapshot({
    provider: 'supabase',
    session: { sessionId: 'session-2' },
    user: null,
    accessToken: null,
    refreshToken: null,
    expiresAt: null,
    lastSyncedAt: 1_800_000_001,
  });
  await persistence.writeBiometricPreferences(preferences);

  await persistence.clearSnapshot();

  assert.equal(await persistence.readSnapshot(), null);
  assert.deepEqual(await persistence.readBiometricPreferences(), preferences);
  assert.deepEqual(await persistence.readAuthLinkState(), {
    awaitingLink: false,
    lastProcessedFingerprint: null,
  });
});

test('invalid persisted json is ignored safely', async () => {
  const storage = new MemoryStorage();
  const persistence = createSessionPersistence<TestSession, TestUser>(storage, 'hypertill.auth');

  await storage.setItem('hypertill.auth.snapshot', '{not-valid-json');
  await storage.setItem('hypertill.auth.biometric', '{also-not-valid-json');
  await storage.setItem('hypertill.auth.linking', '{still-not-valid-json');

  assert.equal(await persistence.readSnapshot(), null);
  assert.equal(await persistence.readBiometricPreferences(), null);
  assert.deepEqual(await persistence.readAuthLinkState(), {
    awaitingLink: false,
    lastProcessedFingerprint: null,
  });
});
