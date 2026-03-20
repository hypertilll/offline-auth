"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { createSessionPersistence } = require('../dist/session/persistence.js');
class MemoryStorage {
    constructor() {
        this.values = new Map();
    }
    async getItem(key) {
        var _a;
        return (_a = this.values.get(key)) !== null && _a !== void 0 ? _a : null;
    }
    async setItem(key, value) {
        this.values.set(key, value);
    }
    async removeItem(key) {
        this.values.delete(key);
    }
}
(0, node_test_1.test)('session persistence round-trips snapshots and biometric preferences', async () => {
    const storage = new MemoryStorage();
    const persistence = createSessionPersistence(storage, 'hypertill.auth');
    const snapshot = {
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
        expiresAt: 1900000000,
        lastSyncedAt: 1800000000,
    };
    const preferences = {
        enabled: true,
        lockOnBackground: true,
        backgroundGracePeriodMs: 15000,
        promptMessage: 'Unlock Hypertill',
        cancelLabel: 'Cancel',
    };
    await persistence.writeSnapshot(snapshot);
    await persistence.writeBiometricPreferences(preferences);
    await persistence.writeAuthLinkState({
        awaitingLink: true,
        lastProcessedFingerprint: 'auth_123',
    });
    strict_1.default.deepEqual(await persistence.readSnapshot(), snapshot);
    strict_1.default.deepEqual(await persistence.readBiometricPreferences(), preferences);
    strict_1.default.deepEqual(await persistence.readAuthLinkState(), {
        awaitingLink: true,
        lastProcessedFingerprint: 'auth_123',
    });
});
(0, node_test_1.test)('clearing the snapshot does not clear biometric preferences', async () => {
    const storage = new MemoryStorage();
    const persistence = createSessionPersistence(storage, 'hypertill.auth');
    const preferences = {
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
        lastSyncedAt: 1800000001,
    });
    await persistence.writeBiometricPreferences(preferences);
    await persistence.clearSnapshot();
    strict_1.default.equal(await persistence.readSnapshot(), null);
    strict_1.default.deepEqual(await persistence.readBiometricPreferences(), preferences);
    strict_1.default.deepEqual(await persistence.readAuthLinkState(), {
        awaitingLink: false,
        lastProcessedFingerprint: null,
    });
});
(0, node_test_1.test)('invalid persisted json is ignored safely', async () => {
    const storage = new MemoryStorage();
    const persistence = createSessionPersistence(storage, 'hypertill.auth');
    await storage.setItem('hypertill.auth.snapshot', '{not-valid-json');
    await storage.setItem('hypertill.auth.biometric', '{also-not-valid-json');
    await storage.setItem('hypertill.auth.linking', '{still-not-valid-json');
    strict_1.default.equal(await persistence.readSnapshot(), null);
    strict_1.default.equal(await persistence.readBiometricPreferences(), null);
    strict_1.default.deepEqual(await persistence.readAuthLinkState(), {
        awaitingLink: false,
        lastProcessedFingerprint: null,
    });
});
