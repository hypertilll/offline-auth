"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUnknownNetworkState = createUnknownNetworkState;
exports.normalizeNetworkState = normalizeNetworkState;
exports.shouldRefreshOnReconnect = shouldRefreshOnReconnect;
function createUnknownNetworkState() {
    return {
        isOnline: null,
        isInternetReachable: null,
        connectionType: null,
        source: 'unknown',
        checkedAt: null,
    };
}
function normalizeNetworkState(value, source, now = Date.now()) {
    var _a, _b;
    if (typeof value === 'boolean') {
        return {
            isOnline: value,
            isInternetReachable: value,
            connectionType: null,
            source,
            checkedAt: now,
        };
    }
    if (!value) {
        return {
            ...createUnknownNetworkState(),
            source,
            checkedAt: now,
        };
    }
    return {
        isOnline: value.isOnline,
        isInternetReachable: (_a = value.isInternetReachable) !== null && _a !== void 0 ? _a : value.isOnline,
        connectionType: (_b = value.connectionType) !== null && _b !== void 0 ? _b : null,
        source,
        checkedAt: now,
    };
}
function shouldRefreshOnReconnect(previous, next, authState) {
    return (previous.isOnline !== true &&
        next.isOnline === true &&
        authState.isAuthenticated &&
        authState.sessionSource === 'snapshot');
}
