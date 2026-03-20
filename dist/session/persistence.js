"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_PERSISTED_AUTH_LINK_STATE = void 0;
exports.createSessionPersistence = createSessionPersistence;
const secureStoreKey_1 = require("../storage/secureStoreKey");
const SNAPSHOT_SUFFIX = 'snapshot';
const BIOMETRIC_SUFFIX = 'biometric';
const LINKING_SUFFIX = 'linking';
exports.DEFAULT_PERSISTED_AUTH_LINK_STATE = {
    awaitingLink: false,
    lastProcessedFingerprint: null,
};
function buildKey(storageKey, suffix) {
    return (0, secureStoreKey_1.joinSecureStoreKey)(storageKey, suffix);
}
async function readJson(storage, key) {
    const value = await storage.getItem(key);
    if (!value) {
        return null;
    }
    try {
        return JSON.parse(value);
    }
    catch {
        return null;
    }
}
async function writeJson(storage, key, value) {
    await storage.setItem(key, JSON.stringify(value));
}
function createSessionPersistence(storage, storageKey) {
    const snapshotKey = buildKey(storageKey, SNAPSHOT_SUFFIX);
    const biometricKey = buildKey(storageKey, BIOMETRIC_SUFFIX);
    const linkingKey = buildKey(storageKey, LINKING_SUFFIX);
    return {
        async readSnapshot() {
            return readJson(storage, snapshotKey);
        },
        async writeSnapshot(snapshot) {
            await writeJson(storage, snapshotKey, snapshot);
        },
        async clearSnapshot() {
            await storage.removeItem(snapshotKey);
        },
        async readBiometricPreferences() {
            return readJson(storage, biometricKey);
        },
        async writeBiometricPreferences(preferences) {
            await writeJson(storage, biometricKey, preferences);
        },
        async readAuthLinkState() {
            var _a;
            return ((_a = (await readJson(storage, linkingKey))) !== null && _a !== void 0 ? _a : exports.DEFAULT_PERSISTED_AUTH_LINK_STATE);
        },
        async writeAuthLinkState(linkState) {
            await writeJson(storage, linkingKey, linkState);
        },
    };
}
