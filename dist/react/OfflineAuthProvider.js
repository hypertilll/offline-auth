"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OfflineAuthProvider = OfflineAuthProvider;
exports.useOfflineAuth = useOfflineAuth;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_native_1 = require("react-native");
const networkState_1 = require("../network/networkState");
const linkFingerprint_1 = require("../linking/linkFingerprint");
const bootstrapState_1 = require("./bootstrapState");
const authErrorMessage_1 = require("./authErrorMessage");
const persistence_1 = require("../session/persistence");
const DEFAULT_BIOMETRIC_PREFERENCES = {
    enabled: false,
    lockOnBackground: true,
    backgroundGracePeriodMs: 15000,
    promptMessage: 'Unlock your session',
    cancelLabel: 'Cancel',
};
const DEFAULT_BIOMETRIC_STATE = {
    enabled: false,
    available: false,
    enrolled: false,
    supportedTypes: [],
    checkedAt: null,
};
const OfflineAuthContext = (0, react_1.createContext)(undefined);
function toErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    return typeof error === 'string' ? error : 'Something went wrong.';
}
function mergeBiometricPreferences(config, persisted) {
    return {
        ...DEFAULT_BIOMETRIC_PREFERENCES,
        ...config,
        ...persisted,
    };
}
function createInitialState(provider) {
    return {
        status: 'booting',
        provider,
        session: null,
        user: null,
        sessionSource: 'none',
        isAuthenticated: false,
        isLocked: false,
        isAwaitingAuthLink: false,
        isProcessingLink: false,
        isUsingOfflineSnapshot: false,
        lastError: null,
        lastSyncedAt: null,
        biometric: DEFAULT_BIOMETRIC_STATE,
        network: (0, networkState_1.createUnknownNetworkState)(),
    };
}
function OfflineAuthProvider({ adapter, storage, storageKey, biometricLock, networkMonitor, config, children, }) {
    const persistence = (0, react_1.useMemo)(() => (0, persistence_1.createSessionPersistence)(storage, storageKey), [storage, storageKey]);
    const [state, setState] = (0, react_1.useState)(() => createInitialState(adapter.provider));
    const stateRef = (0, react_1.useRef)(state);
    const snapshotRef = (0, react_1.useRef)(null);
    const linkStateRef = (0, react_1.useRef)(persistence_1.DEFAULT_PERSISTED_AUTH_LINK_STATE);
    const biometricPreferencesRef = (0, react_1.useRef)(mergeBiometricPreferences(config === null || config === void 0 ? void 0 : config.biometric));
    const backgroundedAtRef = (0, react_1.useRef)(null);
    const networkStateRef = (0, react_1.useRef)((0, networkState_1.createUnknownNetworkState)());
    const reconnectRefreshInFlightRef = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        stateRef.current = state;
        networkStateRef.current = state.network;
    }, [state]);
    const syncBiometricState = (0, react_1.useCallback)(async (availabilityOverride) => {
        const availability = availabilityOverride !== null && availabilityOverride !== void 0 ? availabilityOverride : (biometricLock
            ? await biometricLock.getAvailability()
            : {
                available: false,
                enrolled: false,
                supportedTypes: [],
            });
        setState((current) => ({
            ...current,
            biometric: {
                ...availability,
                enabled: biometricPreferencesRef.current.enabled,
                checkedAt: Date.now(),
            },
        }));
        return availability;
    }, [biometricLock]);
    const persistAuthLinkState = (0, react_1.useCallback)(async (nextStateOrUpdater) => {
        const nextState = typeof nextStateOrUpdater === 'function'
            ? nextStateOrUpdater(linkStateRef.current)
            : nextStateOrUpdater;
        linkStateRef.current = nextState;
        await persistence.writeAuthLinkState(nextState);
        return nextState;
    }, [persistence]);
    const applySnapshot = (0, react_1.useCallback)(async (snapshot, source, options) => {
        snapshotRef.current = snapshot;
        const nextLinkState = await persistAuthLinkState((current) => ({
            ...current,
            awaitingLink: false,
        }));
        setState((current) => {
            var _a, _b;
            return ({
                ...current,
                status: snapshot.user ? 'authenticated' : 'unauthenticated',
                session: snapshot.session,
                user: snapshot.user,
                sessionSource: snapshot.user ? source : 'none',
                isAuthenticated: !!snapshot.user,
                isLocked: snapshot.user ? ((_a = options === null || options === void 0 ? void 0 : options.lock) !== null && _a !== void 0 ? _a : current.isLocked) : false,
                isAwaitingAuthLink: nextLinkState.awaitingLink,
                isProcessingLink: false,
                isUsingOfflineSnapshot: source === 'snapshot' && !!snapshot.user,
                lastError: (_b = options === null || options === void 0 ? void 0 : options.error) !== null && _b !== void 0 ? _b : null,
                lastSyncedAt: snapshot.lastSyncedAt,
            });
        });
    }, [persistAuthLinkState]);
    const persistCurrentSession = (0, react_1.useCallback)(async (session, user) => {
        var _a, _b, _c, _d, _e, _f;
        const snapshot = {
            provider: adapter.provider,
            session,
            user,
            accessToken: (_b = (_a = adapter.getAccessToken) === null || _a === void 0 ? void 0 : _a.call(adapter, session)) !== null && _b !== void 0 ? _b : null,
            refreshToken: (_d = (_c = adapter.getRefreshToken) === null || _c === void 0 ? void 0 : _c.call(adapter, session)) !== null && _d !== void 0 ? _d : null,
            expiresAt: (_f = (_e = adapter.getExpiresAt) === null || _e === void 0 ? void 0 : _e.call(adapter, session)) !== null && _f !== void 0 ? _f : null,
            lastSyncedAt: Date.now(),
        };
        snapshotRef.current = snapshot;
        await persistence.writeSnapshot(snapshot);
        return snapshot;
    }, [adapter, persistence]);
    const applySession = (0, react_1.useCallback)(async (session, source, options) => {
        const user = adapter.getUser(session);
        if (!session || !user) {
            snapshotRef.current = null;
            await persistence.clearSnapshot();
            const nextLinkState = await persistAuthLinkState((current) => ({
                ...current,
                awaitingLink: false,
            }));
            setState((current) => {
                var _a;
                return ({
                    ...current,
                    status: 'unauthenticated',
                    session: null,
                    user: null,
                    sessionSource: 'none',
                    isAuthenticated: false,
                    isLocked: false,
                    isAwaitingAuthLink: nextLinkState.awaitingLink,
                    isProcessingLink: false,
                    isUsingOfflineSnapshot: false,
                    lastError: (_a = options === null || options === void 0 ? void 0 : options.error) !== null && _a !== void 0 ? _a : null,
                    lastSyncedAt: null,
                });
            });
            return;
        }
        const snapshot = await persistCurrentSession(session, user);
        await applySnapshot(snapshot, source, options);
    }, [adapter, applySnapshot, persistAuthLinkState, persistence, persistCurrentSession]);
    const refresh = (0, react_1.useCallback)(async () => {
        try {
            const session = adapter.refreshSession
                ? await adapter.refreshSession()
                : await adapter.getSession();
            if (session) {
                await applySession(session, 'provider', {
                    lock: stateRef.current.isLocked,
                });
                return;
            }
            if ((config === null || config === void 0 ? void 0 : config.keepSignedInOffline) !== false && snapshotRef.current) {
                await applySnapshot(snapshotRef.current, 'snapshot', {
                    lock: stateRef.current.isLocked,
                });
                return;
            }
            await applySession(null, 'none');
        }
        catch (error) {
            if ((config === null || config === void 0 ? void 0 : config.keepSignedInOffline) !== false && snapshotRef.current) {
                await applySnapshot(snapshotRef.current, 'snapshot', {
                    lock: stateRef.current.isLocked,
                    error: toErrorMessage(error),
                });
                return;
            }
            await applySession(null, 'none', {
                error: toErrorMessage(error),
            });
        }
    }, [adapter, applySession, applySnapshot, config === null || config === void 0 ? void 0 : config.keepSignedInOffline]);
    const applyNetworkState = (0, react_1.useCallback)((value, source) => {
        const nextNetwork = (0, networkState_1.normalizeNetworkState)(value, source);
        const shouldRefresh = (0, networkState_1.shouldRefreshOnReconnect)(networkStateRef.current, nextNetwork, stateRef.current);
        networkStateRef.current = nextNetwork;
        setState((current) => ({
            ...current,
            network: nextNetwork,
        }));
        if (!shouldRefresh || reconnectRefreshInFlightRef.current) {
            return;
        }
        reconnectRefreshInFlightRef.current = true;
        void refresh().finally(() => {
            reconnectRefreshInFlightRef.current = false;
        });
    }, [refresh]);
    const signOut = (0, react_1.useCallback)(async () => {
        await adapter.signOut();
        await applySession(null, 'none');
    }, [adapter, applySession]);
    const sendMagicLink = (0, react_1.useCallback)(async (input) => {
        if (!adapter.sendMagicLink) {
            throw new Error(`${adapter.provider} does not support magic links.`);
        }
        await adapter.sendMagicLink(input);
        const nextLinkState = await persistAuthLinkState({
            awaitingLink: true,
            lastProcessedFingerprint: null,
        });
        setState((current) => ({
            ...current,
            isAwaitingAuthLink: nextLinkState.awaitingLink,
            lastError: null,
        }));
    }, [adapter, persistAuthLinkState]);
    const signInWithPassword = (0, react_1.useCallback)(async (input) => {
        if (!adapter.signInWithPassword) {
            throw new Error(`${adapter.provider} does not support password sign in.`);
        }
        const session = await adapter.signInWithPassword(input);
        await applySession(session, 'provider', {
            lock: false,
        });
    }, [adapter, applySession]);
    const signUp = (0, react_1.useCallback)(async (input) => {
        if (!adapter.signUp) {
            throw new Error(`${adapter.provider} does not support sign up.`);
        }
        const session = await adapter.signUp(input);
        await applySession(session, session ? 'provider' : 'none', {
            lock: false,
        });
    }, [adapter, applySession]);
    const updateProfile = (0, react_1.useCallback)(async (input) => {
        if (!adapter.updateProfile) {
            throw new Error(`${adapter.provider} does not support profile updates.`);
        }
        const user = await adapter.updateProfile(input);
        if (!user || !snapshotRef.current) {
            return;
        }
        const nextSnapshot = {
            ...snapshotRef.current,
            user,
            lastSyncedAt: Date.now(),
        };
        snapshotRef.current = nextSnapshot;
        await persistence.writeSnapshot(nextSnapshot);
        setState((current) => ({
            ...current,
            user,
            lastSyncedAt: nextSnapshot.lastSyncedAt,
        }));
    }, [adapter, persistence]);
    const handleUrl = (0, react_1.useCallback)(async (url) => {
        if (!adapter.exchangeUrl) {
            return false;
        }
        const fingerprint = (0, linkFingerprint_1.createAuthLinkFingerprint)(url);
        if (linkStateRef.current.lastProcessedFingerprint === fingerprint) {
            return false;
        }
        setState((current) => ({
            ...current,
            isAwaitingAuthLink: false,
            isProcessingLink: true,
            lastError: null,
        }));
        try {
            const session = await adapter.exchangeUrl(url);
            await persistAuthLinkState({
                awaitingLink: false,
                lastProcessedFingerprint: fingerprint,
            });
            if (!session) {
                setState((current) => ({
                    ...current,
                    isAwaitingAuthLink: false,
                    isProcessingLink: false,
                }));
                return false;
            }
            await applySession(session, 'provider', {
                lock: false,
            });
            return true;
        }
        catch (error) {
            await persistAuthLinkState({
                awaitingLink: false,
                lastProcessedFingerprint: fingerprint,
            });
            setState((current) => ({
                ...current,
                isAwaitingAuthLink: false,
                isProcessingLink: false,
                lastError: (0, authErrorMessage_1.toAuthLinkErrorMessage)(error),
            }));
            throw error;
        }
    }, [adapter, applySession, persistAuthLinkState]);
    const lock = (0, react_1.useCallback)(async () => {
        if (!stateRef.current.isAuthenticated) {
            return;
        }
        setState((current) => ({
            ...current,
            isLocked: true,
        }));
    }, []);
    const unlock = (0, react_1.useCallback)(async (options) => {
        var _a, _b;
        if (!stateRef.current.isAuthenticated) {
            return false;
        }
        if (!biometricPreferencesRef.current.enabled || !biometricLock) {
            setState((current) => ({
                ...current,
                isLocked: false,
                lastError: null,
            }));
            return true;
        }
        const success = await biometricLock.authenticate({
            promptMessage: (_a = options === null || options === void 0 ? void 0 : options.promptMessage) !== null && _a !== void 0 ? _a : biometricPreferencesRef.current.promptMessage,
            cancelLabel: (_b = options === null || options === void 0 ? void 0 : options.cancelLabel) !== null && _b !== void 0 ? _b : biometricPreferencesRef.current.cancelLabel,
        });
        if (success) {
            setState((current) => ({
                ...current,
                isLocked: false,
                lastError: null,
            }));
        }
        return success;
    }, [biometricLock]);
    const enableBiometricLock = (0, react_1.useCallback)(async (options) => {
        if (!biometricLock) {
            throw new Error('Biometric lock is not configured for this app.');
        }
        const availability = await biometricLock.getAvailability();
        if (!availability.available) {
            throw new Error(availability.enrolled
                ? 'Biometric authentication is unavailable on this device.'
                : 'Set up fingerprint, Face ID, or device biometrics first.');
        }
        const preferences = {
            ...biometricPreferencesRef.current,
            ...options,
            enabled: true,
        };
        const confirmed = await biometricLock.authenticate({
            promptMessage: preferences.promptMessage,
            cancelLabel: preferences.cancelLabel,
        });
        if (!confirmed) {
            throw new Error('Biometric confirmation was cancelled.');
        }
        biometricPreferencesRef.current = preferences;
        await persistence.writeBiometricPreferences(preferences);
        await syncBiometricState(availability);
        setState((current) => ({
            ...current,
            isLocked: false,
        }));
        return availability;
    }, [biometricLock, persistence, syncBiometricState]);
    const disableBiometricLock = (0, react_1.useCallback)(async () => {
        biometricPreferencesRef.current = {
            ...biometricPreferencesRef.current,
            enabled: false,
        };
        await persistence.writeBiometricPreferences(biometricPreferencesRef.current);
        await syncBiometricState();
        setState((current) => ({
            ...current,
            isLocked: false,
        }));
    }, [persistence, syncBiometricState]);
    (0, react_1.useEffect)(() => {
        var _a;
        let active = true;
        async function bootstrap() {
            try {
                const persistedBiometricPreferences = await persistence.readBiometricPreferences();
                biometricPreferencesRef.current = mergeBiometricPreferences(config === null || config === void 0 ? void 0 : config.biometric, persistedBiometricPreferences);
                linkStateRef.current = await persistence.readAuthLinkState();
                const availability = await syncBiometricState();
                const snapshot = (config === null || config === void 0 ? void 0 : config.keepSignedInOffline) !== false ? await persistence.readSnapshot() : null;
                snapshotRef.current = snapshot;
                const session = await adapter.getSession();
                if (!active) {
                    return;
                }
                // Another auth flow, like deep-link exchange, may have already resolved the session
                // while bootstrap was waiting on storage or provider I/O. In that case, do not
                // overwrite the newer state with stale bootstrap results.
                if (!(0, bootstrapState_1.canApplyBootstrapResult)(stateRef.current.status)) {
                    return;
                }
                if (session) {
                    await applySession(session, 'provider', {
                        lock: biometricPreferencesRef.current.enabled,
                    });
                    return;
                }
                if (snapshot) {
                    await applySnapshot(snapshot, 'snapshot', {
                        lock: biometricPreferencesRef.current.enabled,
                    });
                    return;
                }
                setState((current) => ({
                    ...current,
                    status: 'unauthenticated',
                    isAwaitingAuthLink: linkStateRef.current.awaitingLink,
                    biometric: {
                        ...availability,
                        enabled: biometricPreferencesRef.current.enabled,
                        checkedAt: Date.now(),
                    },
                }));
            }
            catch (error) {
                if (!active) {
                    return;
                }
                if (!(0, bootstrapState_1.canApplyBootstrapResult)(stateRef.current.status)) {
                    return;
                }
                if ((config === null || config === void 0 ? void 0 : config.keepSignedInOffline) !== false && snapshotRef.current) {
                    await applySnapshot(snapshotRef.current, 'snapshot', {
                        lock: biometricPreferencesRef.current.enabled,
                        error: toErrorMessage(error),
                    });
                    return;
                }
                setState((current) => ({
                    ...current,
                    status: 'unauthenticated',
                    isAwaitingAuthLink: linkStateRef.current.awaitingLink,
                    lastError: toErrorMessage(error),
                }));
            }
        }
        void bootstrap();
        const unsubscribe = (_a = adapter.onSessionChange) === null || _a === void 0 ? void 0 : _a.call(adapter, (event) => {
            if (event.session) {
                void applySession(event.session, 'provider', {
                    lock: stateRef.current.isLocked,
                });
                return;
            }
            void applySession(null, 'none');
        });
        return () => {
            active = false;
            unsubscribe === null || unsubscribe === void 0 ? void 0 : unsubscribe();
        };
    }, [
        adapter,
        applySession,
        applySnapshot,
        config === null || config === void 0 ? void 0 : config.biometric,
        config === null || config === void 0 ? void 0 : config.keepSignedInOffline,
        persistence,
        syncBiometricState,
    ]);
    (0, react_1.useEffect)(() => {
        var _a;
        if (networkMonitor) {
            let active = true;
            void Promise.resolve(networkMonitor.getCurrentState())
                .then((value) => {
                if (!active) {
                    return;
                }
                applyNetworkState(value, 'monitor');
            })
                .catch(() => {
                if (!active) {
                    return;
                }
                applyNetworkState(null, 'unknown');
            });
            const unsubscribe = (_a = networkMonitor.subscribe) === null || _a === void 0 ? void 0 : _a.call(networkMonitor, (value) => {
                applyNetworkState(value, 'monitor');
            });
            return () => {
                active = false;
                unsubscribe === null || unsubscribe === void 0 ? void 0 : unsubscribe();
            };
        }
        if (react_native_1.Platform.OS === 'web' &&
            typeof window !== 'undefined' &&
            typeof navigator !== 'undefined') {
            const update = () => {
                applyNetworkState({
                    isOnline: navigator.onLine,
                    isInternetReachable: navigator.onLine,
                    connectionType: null,
                }, 'browser');
            };
            update();
            window.addEventListener('online', update);
            window.addEventListener('offline', update);
            return () => {
                window.removeEventListener('online', update);
                window.removeEventListener('offline', update);
            };
        }
        applyNetworkState(null, 'unknown');
        return undefined;
    }, [applyNetworkState, networkMonitor]);
    (0, react_1.useEffect)(() => {
        const handleForegroundReturn = () => {
            if (!biometricPreferencesRef.current.enabled ||
                !biometricPreferencesRef.current.lockOnBackground ||
                !stateRef.current.isAuthenticated) {
                backgroundedAtRef.current = null;
                return;
            }
            const elapsed = backgroundedAtRef.current
                ? Date.now() - backgroundedAtRef.current
                : Number.POSITIVE_INFINITY;
            backgroundedAtRef.current = null;
            if (elapsed >= biometricPreferencesRef.current.backgroundGracePeriodMs) {
                setState((current) => ({
                    ...current,
                    isLocked: true,
                }));
            }
        };
        if (react_native_1.Platform.OS === 'web' && typeof document !== 'undefined') {
            const onVisibilityChange = () => {
                if (document.visibilityState === 'hidden') {
                    backgroundedAtRef.current = Date.now();
                    return;
                }
                if (document.visibilityState === 'visible') {
                    handleForegroundReturn();
                }
            };
            document.addEventListener('visibilitychange', onVisibilityChange);
            return () => {
                document.removeEventListener('visibilitychange', onVisibilityChange);
            };
        }
        const subscription = react_native_1.AppState.addEventListener('change', (nextState) => {
            if (nextState === 'active') {
                handleForegroundReturn();
                return;
            }
            backgroundedAtRef.current = Date.now();
        });
        return () => subscription.remove();
    }, []);
    const value = (0, react_1.useMemo)(() => ({
        ...state,
        refresh,
        signOut,
        sendMagicLink,
        signInWithPassword,
        signUp,
        updateProfile,
        handleUrl,
        lock,
        unlock,
        enableBiometricLock,
        disableBiometricLock,
    }), [
        state,
        refresh,
        signOut,
        sendMagicLink,
        signInWithPassword,
        signUp,
        updateProfile,
        handleUrl,
        lock,
        unlock,
        enableBiometricLock,
        disableBiometricLock,
    ]);
    return ((0, jsx_runtime_1.jsx)(OfflineAuthContext.Provider, { value: value, children: children }));
}
function useOfflineAuth() {
    const context = (0, react_1.useContext)(OfflineAuthContext);
    if (!context) {
        throw new Error('useOfflineAuth must be used inside OfflineAuthProvider.');
    }
    return context;
}
