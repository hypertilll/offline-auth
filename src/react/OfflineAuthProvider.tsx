import React, {
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';

import {
  createUnknownNetworkState,
  normalizeNetworkState,
  shouldRefreshOnReconnect,
} from '../network/networkState';
import { createAuthLinkFingerprint } from '../linking/linkFingerprint';
import { canApplyBootstrapResult } from './bootstrapState';
import { toAuthLinkErrorMessage } from './authErrorMessage';
import {
  DEFAULT_PERSISTED_AUTH_LINK_STATE,
  type PersistedAuthLinkState,
  createSessionPersistence,
} from '../session/persistence';
import type {
  AuthAdapter,
  BiometricAvailability,
  BiometricLock,
  BiometricLockPreferences,
  BiometricPromptOptions,
  BiometricState,
  JsonObject,
  MagicLinkPayload,
  NetworkMonitor,
  NetworkMonitorValue,
  NetworkStateSource,
  NormalizedAuthUser,
  OfflineAuthConfig,
  OfflineAuthContextValue,
  OfflineAuthState,
  PasswordSignInPayload,
  PersistedAuthSnapshot,
  SessionSource,
  SignUpPayload,
  StorageAdapter,
} from '../types';

const DEFAULT_BIOMETRIC_PREFERENCES: BiometricLockPreferences = {
  enabled: false,
  lockOnBackground: true,
  backgroundGracePeriodMs: 15_000,
  promptMessage: 'Unlock your session',
  cancelLabel: 'Cancel',
};

const DEFAULT_BIOMETRIC_STATE: BiometricState = {
  enabled: false,
  available: false,
  enrolled: false,
  supportedTypes: [],
  checkedAt: null,
};

type UnknownUser = NormalizedAuthUser<JsonObject, JsonObject, unknown>;
type UnknownContextValue = OfflineAuthContextValue<
  unknown,
  UnknownUser,
  JsonObject,
  JsonObject,
  JsonObject
>;

const OfflineAuthContext = createContext<UnknownContextValue | undefined>(undefined);

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return typeof error === 'string' ? error : 'Something went wrong.';
}

function mergeBiometricPreferences(
  config?: Partial<BiometricLockPreferences>,
  persisted?: BiometricLockPreferences | null,
): BiometricLockPreferences {
  return {
    ...DEFAULT_BIOMETRIC_PREFERENCES,
    ...config,
    ...persisted,
  };
}

function createInitialState<TSession, TUser extends NormalizedAuthUser>(
  provider: string,
): OfflineAuthState<TSession, TUser> {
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
    network: createUnknownNetworkState(),
  };
}

export interface OfflineAuthProviderProps<
  TSession = unknown,
  TUser extends NormalizedAuthUser = NormalizedAuthUser,
  TProfileUpdate extends JsonObject = JsonObject,
  TMagicLinkMetadata extends JsonObject = JsonObject,
  TSignUpMetadata extends JsonObject = TMagicLinkMetadata,
> {
  adapter: AuthAdapter<
    TSession,
    TUser,
    TProfileUpdate,
    TMagicLinkMetadata,
    TSignUpMetadata
  >;
  storage: StorageAdapter;
  storageKey: string;
  biometricLock?: BiometricLock;
  networkMonitor?: NetworkMonitor;
  config?: OfflineAuthConfig;
}

export function OfflineAuthProvider<
  TSession = unknown,
  TUser extends NormalizedAuthUser = NormalizedAuthUser,
  TProfileUpdate extends JsonObject = JsonObject,
  TMagicLinkMetadata extends JsonObject = JsonObject,
  TSignUpMetadata extends JsonObject = TMagicLinkMetadata,
>({
  adapter,
  storage,
  storageKey,
  biometricLock,
  networkMonitor,
  config,
  children,
}: PropsWithChildren<
  OfflineAuthProviderProps<
    TSession,
    TUser,
    TProfileUpdate,
    TMagicLinkMetadata,
    TSignUpMetadata
  >
>) {
  const persistence = useMemo(
    () => createSessionPersistence<TSession, TUser>(storage, storageKey),
    [storage, storageKey],
  );
  const [state, setState] = useState<OfflineAuthState<TSession, TUser>>(() =>
    createInitialState<TSession, TUser>(adapter.provider),
  );
  const stateRef = useRef(state);
  const snapshotRef = useRef<PersistedAuthSnapshot<TSession, TUser> | null>(null);
  const linkStateRef = useRef<PersistedAuthLinkState>(DEFAULT_PERSISTED_AUTH_LINK_STATE);
  const biometricPreferencesRef = useRef<BiometricLockPreferences>(
    mergeBiometricPreferences(config?.biometric),
  );
  const backgroundedAtRef = useRef<number | null>(null);
  const networkStateRef = useRef(createUnknownNetworkState());
  const reconnectRefreshInFlightRef = useRef(false);

  useEffect(() => {
    stateRef.current = state;
    networkStateRef.current = state.network;
  }, [state]);

  const syncBiometricState = useCallback(
    async (availabilityOverride?: BiometricAvailability) => {
      const availability =
        availabilityOverride ??
        (biometricLock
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
    },
    [biometricLock],
  );

  const persistAuthLinkState = useCallback(
    async (
      nextStateOrUpdater:
        | PersistedAuthLinkState
        | ((current: PersistedAuthLinkState) => PersistedAuthLinkState),
    ) => {
      const nextState =
        typeof nextStateOrUpdater === 'function'
          ? nextStateOrUpdater(linkStateRef.current)
          : nextStateOrUpdater;

      linkStateRef.current = nextState;
      await persistence.writeAuthLinkState(nextState);
      return nextState;
    },
    [persistence],
  );

  const applySnapshot = useCallback(
    async (
      snapshot: PersistedAuthSnapshot<TSession, TUser>,
      source: SessionSource,
      options?: {
        lock?: boolean;
        error?: string | null;
      },
    ) => {
      snapshotRef.current = snapshot;
      const nextLinkState = await persistAuthLinkState((current) => ({
        ...current,
        awaitingLink: false,
      }));

      setState((current) => ({
        ...current,
        status: snapshot.user ? 'authenticated' : 'unauthenticated',
        session: snapshot.session,
        user: snapshot.user,
        sessionSource: snapshot.user ? source : 'none',
        isAuthenticated: !!snapshot.user,
        isLocked: snapshot.user ? (options?.lock ?? current.isLocked) : false,
        isAwaitingAuthLink: nextLinkState.awaitingLink,
        isProcessingLink: false,
        isUsingOfflineSnapshot: source === 'snapshot' && !!snapshot.user,
        lastError: options?.error ?? null,
        lastSyncedAt: snapshot.lastSyncedAt,
      }));
    },
    [persistAuthLinkState],
  );

  const persistCurrentSession = useCallback(
    async (session: TSession, user: TUser | null) => {
      const snapshot: PersistedAuthSnapshot<TSession, TUser> = {
        provider: adapter.provider,
        session,
        user,
        accessToken: adapter.getAccessToken?.(session) ?? null,
        refreshToken: adapter.getRefreshToken?.(session) ?? null,
        expiresAt: adapter.getExpiresAt?.(session) ?? null,
        lastSyncedAt: Date.now(),
      };

      snapshotRef.current = snapshot;
      await persistence.writeSnapshot(snapshot);
      return snapshot;
    },
    [adapter, persistence],
  );

  const applySession = useCallback(
    async (
      session: TSession | null,
      source: SessionSource,
      options?: {
        lock?: boolean;
        error?: string | null;
      },
    ) => {
      const user = adapter.getUser(session);

      if (!session || !user) {
        snapshotRef.current = null;
        await persistence.clearSnapshot();
        const nextLinkState = await persistAuthLinkState((current) => ({
          ...current,
          awaitingLink: false,
        }));

        setState((current) => ({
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
          lastError: options?.error ?? null,
          lastSyncedAt: null,
        }));

        return;
      }

      const snapshot = await persistCurrentSession(session, user);
      await applySnapshot(snapshot, source, options);
    },
    [adapter, applySnapshot, persistAuthLinkState, persistence, persistCurrentSession],
  );

  const refresh = useCallback(async () => {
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

      if (config?.keepSignedInOffline !== false && snapshotRef.current) {
        await applySnapshot(snapshotRef.current, 'snapshot', {
          lock: stateRef.current.isLocked,
        });
        return;
      }

      await applySession(null, 'none');
    } catch (error) {
      if (config?.keepSignedInOffline !== false && snapshotRef.current) {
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
  }, [adapter, applySession, applySnapshot, config?.keepSignedInOffline]);

  const applyNetworkState = useCallback(
    (value: NetworkMonitorValue, source: NetworkStateSource) => {
      const nextNetwork = normalizeNetworkState(value, source);
      const shouldRefresh = shouldRefreshOnReconnect(
        networkStateRef.current,
        nextNetwork,
        stateRef.current,
      );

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
    },
    [refresh],
  );

  const signOut = useCallback(async () => {
    await adapter.signOut();
    await applySession(null, 'none');
  }, [adapter, applySession]);

  const sendMagicLink = useCallback(
    async (input: MagicLinkPayload<TMagicLinkMetadata>) => {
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
    },
    [adapter, persistAuthLinkState],
  );

  const signInWithPassword = useCallback(
    async (input: PasswordSignInPayload) => {
      if (!adapter.signInWithPassword) {
        throw new Error(`${adapter.provider} does not support password sign in.`);
      }

      const session = await adapter.signInWithPassword(input);
      await applySession(session, 'provider', {
        lock: false,
      });
    },
    [adapter, applySession],
  );

  const signUp = useCallback(
    async (input: SignUpPayload<TSignUpMetadata>) => {
      if (!adapter.signUp) {
        throw new Error(`${adapter.provider} does not support sign up.`);
      }

      const session = await adapter.signUp(input);
      await applySession(session, session ? 'provider' : 'none', {
        lock: false,
      });
    },
    [adapter, applySession],
  );

  const updateProfile = useCallback(
    async (input: TProfileUpdate) => {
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
    },
    [adapter, persistence],
  );

  const handleUrl = useCallback(
    async (url: string) => {
      if (!adapter.exchangeUrl) {
        return false;
      }

      const fingerprint = createAuthLinkFingerprint(url);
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
      } catch (error) {
        await persistAuthLinkState({
          awaitingLink: false,
          lastProcessedFingerprint: fingerprint,
        });
        setState((current) => ({
          ...current,
          isAwaitingAuthLink: false,
          isProcessingLink: false,
          lastError: toAuthLinkErrorMessage(error),
        }));
        throw error;
      }
    },
    [adapter, applySession, persistAuthLinkState],
  );

  const lock = useCallback(async () => {
    if (!stateRef.current.isAuthenticated) {
      return;
    }

    setState((current) => ({
      ...current,
      isLocked: true,
    }));
  }, []);

  const unlock = useCallback(
    async (options?: BiometricPromptOptions) => {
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
        promptMessage:
          options?.promptMessage ?? biometricPreferencesRef.current.promptMessage,
        cancelLabel: options?.cancelLabel ?? biometricPreferencesRef.current.cancelLabel,
      });

      if (success) {
        setState((current) => ({
          ...current,
          isLocked: false,
          lastError: null,
        }));
      }

      return success;
    },
    [biometricLock],
  );

  const enableBiometricLock = useCallback(
    async (options?: Partial<BiometricLockPreferences>) => {
      if (!biometricLock) {
        throw new Error('Biometric lock is not configured for this app.');
      }

      const availability = await biometricLock.getAvailability();
      if (!availability.available) {
        throw new Error(
          availability.enrolled
            ? 'Biometric authentication is unavailable on this device.'
            : 'Set up fingerprint, Face ID, or device biometrics first.',
        );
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
    },
    [biometricLock, persistence, syncBiometricState],
  );

  const disableBiometricLock = useCallback(async () => {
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

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const persistedBiometricPreferences = await persistence.readBiometricPreferences();
        biometricPreferencesRef.current = mergeBiometricPreferences(
          config?.biometric,
          persistedBiometricPreferences,
        );
        linkStateRef.current = await persistence.readAuthLinkState();

        const availability = await syncBiometricState();
        const snapshot =
          config?.keepSignedInOffline !== false ? await persistence.readSnapshot() : null;
        snapshotRef.current = snapshot;

        const session = await adapter.getSession();
        if (!active) {
          return;
        }

        // Another auth flow, like deep-link exchange, may have already resolved the session
        // while bootstrap was waiting on storage or provider I/O. In that case, do not
        // overwrite the newer state with stale bootstrap results.
        if (!canApplyBootstrapResult(stateRef.current.status)) {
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
      } catch (error) {
        if (!active) {
          return;
        }

        if (!canApplyBootstrapResult(stateRef.current.status)) {
          return;
        }

        if (config?.keepSignedInOffline !== false && snapshotRef.current) {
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

    const unsubscribe = adapter.onSessionChange?.((event) => {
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
      unsubscribe?.();
    };
  }, [
    adapter,
    applySession,
    applySnapshot,
    config?.biometric,
    config?.keepSignedInOffline,
    persistence,
    syncBiometricState,
  ]);

  useEffect(() => {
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

      const unsubscribe = networkMonitor.subscribe?.((value) => {
        applyNetworkState(value, 'monitor');
      });

      return () => {
        active = false;
        unsubscribe?.();
      };
    }

    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined'
    ) {
      const update = () => {
        applyNetworkState(
          {
            isOnline: navigator.onLine,
            isInternetReachable: navigator.onLine,
            connectionType: null,
          },
          'browser',
        );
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

  useEffect(() => {
    const handleForegroundReturn = () => {
      if (
        !biometricPreferencesRef.current.enabled ||
        !biometricPreferencesRef.current.lockOnBackground ||
        !stateRef.current.isAuthenticated
      ) {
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

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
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

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        handleForegroundReturn();
        return;
      }

      backgroundedAtRef.current = Date.now();
    });

    return () => subscription.remove();
  }, []);

  const value = useMemo<
    OfflineAuthContextValue<
      TSession,
      TUser,
      TProfileUpdate,
      TMagicLinkMetadata,
      TSignUpMetadata
    >
  >(
    () => ({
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
    }),
    [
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
    ],
  );

  return (
    <OfflineAuthContext.Provider value={value as unknown as UnknownContextValue}>
      {children}
    </OfflineAuthContext.Provider>
  );
}

export function useOfflineAuth<
  TSession = unknown,
  TUser extends NormalizedAuthUser = NormalizedAuthUser,
  TProfileUpdate extends JsonObject = JsonObject,
  TMagicLinkMetadata extends JsonObject = JsonObject,
  TSignUpMetadata extends JsonObject = TMagicLinkMetadata,
>(): OfflineAuthContextValue<
  TSession,
  TUser,
  TProfileUpdate,
  TMagicLinkMetadata,
  TSignUpMetadata
> {
  const context = useContext(OfflineAuthContext);
  if (!context) {
    throw new Error('useOfflineAuth must be used inside OfflineAuthProvider.');
  }

  return context as unknown as OfflineAuthContextValue<
    TSession,
    TUser,
    TProfileUpdate,
    TMagicLinkMetadata,
    TSignUpMetadata
  >;
}
