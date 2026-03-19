"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { createUnknownNetworkState, normalizeNetworkState, shouldRefreshOnReconnect } = require('../dist/network/networkState.js');
(0, node_test_1.test)('normalizes boolean monitor values into network state', () => {
    const network = normalizeNetworkState(true, 'monitor', 1234);
    strict_1.default.deepEqual(network, {
        isOnline: true,
        isInternetReachable: true,
        connectionType: null,
        source: 'monitor',
        checkedAt: 1234,
    });
});
(0, node_test_1.test)('normalizes structured network values and preserves connection type', () => {
    const network = normalizeNetworkState({
        isOnline: false,
        isInternetReachable: false,
        connectionType: 'wifi',
    }, 'monitor', 5678);
    strict_1.default.deepEqual(network, {
        isOnline: false,
        isInternetReachable: false,
        connectionType: 'wifi',
        source: 'monitor',
        checkedAt: 5678,
    });
});
(0, node_test_1.test)('unknown network values fall back to the unknown state shape', () => {
    const unknown = createUnknownNetworkState();
    const network = normalizeNetworkState(null, 'unknown', 9999);
    strict_1.default.deepEqual(network, {
        ...unknown,
        source: 'unknown',
        checkedAt: 9999,
    });
});
(0, node_test_1.test)('reconnect refresh only triggers for authenticated snapshot sessions', () => {
    const previous = {
        isOnline: false,
        isInternetReachable: false,
        connectionType: null,
        source: 'monitor',
        checkedAt: 1000,
    };
    const next = {
        isOnline: true,
        isInternetReachable: true,
        connectionType: 'wifi',
        source: 'monitor',
        checkedAt: 2000,
    };
    strict_1.default.equal(shouldRefreshOnReconnect(previous, next, {
        isAuthenticated: true,
        sessionSource: 'snapshot',
    }), true);
    strict_1.default.equal(shouldRefreshOnReconnect(previous, next, {
        isAuthenticated: true,
        sessionSource: 'provider',
    }), false);
    strict_1.default.equal(shouldRefreshOnReconnect(previous, next, {
        isAuthenticated: false,
        sessionSource: 'snapshot',
    }), false);
});
