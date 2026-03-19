"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUniversalExpoStorage = createUniversalExpoStorage;
exports.createMemoryStorage = createMemoryStorage;
const SecureStore = __importStar(require("expo-secure-store"));
const react_native_1 = require("react-native");
const chunkedValue_1 = require("./chunkedValue");
const secureStoreKey_1 = require("./secureStoreKey");
const memoryStorage = new Map();
function getBrowserStorage() {
    if (typeof window === 'undefined') {
        return null;
    }
    try {
        return window.localStorage;
    }
    catch {
        return null;
    }
}
function createChunkKey(baseKey, index) {
    return `${baseKey}.__chunk_${index}`;
}
function createUniversalExpoStorage(options) {
    const secureStoreOptions = {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        ...options === null || options === void 0 ? void 0 : options.secureStoreOptions,
    };
    const readNativeValue = async (key) => {
        const rootValue = await SecureStore.getItemAsync(key);
        const chunkCount = (0, chunkedValue_1.parseChunkMarker)(rootValue);
        if (!chunkCount) {
            return rootValue;
        }
        const chunks = await Promise.all(Array.from({ length: chunkCount }, (_, index) => SecureStore.getItemAsync(createChunkKey(key, index))));
        if (chunks.some((chunk) => chunk === null)) {
            return null;
        }
        return chunks.join('');
    };
    const clearNativeChunks = async (key, chunkCount) => {
        await Promise.all(Array.from({ length: chunkCount }, (_, index) => SecureStore.deleteItemAsync(createChunkKey(key, index))));
    };
    const writeNativeValue = async (key, value) => {
        const existingValue = await SecureStore.getItemAsync(key);
        const existingChunkCount = (0, chunkedValue_1.parseChunkMarker)(existingValue);
        if (existingChunkCount) {
            await clearNativeChunks(key, existingChunkCount);
        }
        const chunks = (0, chunkedValue_1.chunkStoredValue)(value);
        if (chunks.length === 1) {
            await SecureStore.setItemAsync(key, value, secureStoreOptions);
            return;
        }
        await Promise.all(chunks.map((chunk, index) => SecureStore.setItemAsync(createChunkKey(key, index), chunk, secureStoreOptions)));
        await SecureStore.setItemAsync(key, (0, chunkedValue_1.createChunkMarker)(chunks.length), secureStoreOptions);
    };
    const deleteNativeValue = async (key) => {
        const existingValue = await SecureStore.getItemAsync(key);
        const existingChunkCount = (0, chunkedValue_1.parseChunkMarker)(existingValue);
        if (existingChunkCount) {
            await clearNativeChunks(key, existingChunkCount);
        }
        await SecureStore.deleteItemAsync(key);
    };
    return {
        isServer: false,
        async getItem(key) {
            var _a;
            if (react_native_1.Platform.OS === 'web') {
                const browserStorage = getBrowserStorage();
                if (browserStorage) {
                    return browserStorage.getItem(key);
                }
                return (_a = memoryStorage.get(key)) !== null && _a !== void 0 ? _a : null;
            }
            return readNativeValue((0, secureStoreKey_1.toSecureStoreKey)(key));
        },
        async setItem(key, value) {
            if (react_native_1.Platform.OS === 'web') {
                const browserStorage = getBrowserStorage();
                if (browserStorage) {
                    browserStorage.setItem(key, value);
                    return;
                }
                memoryStorage.set(key, value);
                return;
            }
            await writeNativeValue((0, secureStoreKey_1.toSecureStoreKey)(key), value);
        },
        async removeItem(key) {
            if (react_native_1.Platform.OS === 'web') {
                const browserStorage = getBrowserStorage();
                if (browserStorage) {
                    browserStorage.removeItem(key);
                    return;
                }
                memoryStorage.delete(key);
                return;
            }
            await deleteNativeValue((0, secureStoreKey_1.toSecureStoreKey)(key));
        },
    };
}
function createMemoryStorage() {
    return {
        isServer: false,
        async getItem(key) {
            var _a;
            return (_a = memoryStorage.get(key)) !== null && _a !== void 0 ? _a : null;
        },
        async setItem(key, value) {
            memoryStorage.set(key, value);
        },
        async removeItem(key) {
            memoryStorage.delete(key);
        },
    };
}
