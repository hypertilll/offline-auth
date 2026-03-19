"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { joinSecureStoreKey, toSecureStoreKey } = require('../dist/storage/secureStoreKey.js');
(0, node_test_1.test)('encodes secure-store keys using only supported native characters', () => {
    strict_1.default.equal(toSecureStoreKey('hyperbooks.offline-auth:snapshot'), 'hyperbooks.offline-auth_x3A_snapshot');
    strict_1.default.equal(toSecureStoreKey('  '), 'offline_auth');
});
(0, node_test_1.test)('joins secure-store keys without using native-invalid separators', () => {
    strict_1.default.equal(joinSecureStoreKey('hyperbooks.offline-auth', 'biometric'), 'hyperbooks.offline-auth.biometric');
});
