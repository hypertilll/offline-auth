---
id: api
title: API Reference
slug: /api
description: Public API for offline-auth, including the provider, storage, linking, network, biometric, and Supabase helpers.
---

# API Reference

## Package Entry Points

- `offline-auth`
  - `OfflineAuthProvider`, `useOfflineAuth`, `defineAuthAdapter`, shared types
- `offline-auth/supabase`
  - `createSupabaseAuthAdapter`, `SupabaseAuthUser`
- `offline-auth/storage`
  - `createUniversalExpoStorage`, `createMemoryStorage`
- `offline-auth/biometric`
  - `createExpoBiometricLock`
- `offline-auth/linking`
  - `useOfflineAuthLinking`
- `offline-auth/network`
  - `createExpoNetworkMonitor`, `defineNetworkMonitor`
- `offline-auth/types`
  - public type exports for adapter, state, payloads, and helpers

## `createUniversalExpoStorage(options?)`

Import from `offline-auth/storage`.

Creates a storage adapter with this behavior:

- native: `expo-secure-store`
- web: `window.localStorage`
- fallback: in-memory storage when browser storage is unavailable
- native keys are normalized automatically to SecureStore-safe characters
- native values are chunked automatically when they are too large for a single SecureStore write

### Returns

```ts
interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  isServer?: boolean;
}
```

## `createMemoryStorage()`

Import from `offline-auth/storage`.

Creates a memory-only `StorageAdapter`. This is useful for tests, SSR-safe fallbacks, or environments where persistent storage is intentionally disabled.

## `createExpoBiometricLock(options?)`

Import from `offline-auth/biometric`.

Creates an Expo-native biometric lock helper.

### Returns

```ts
interface BiometricLock {
  getAvailability(): Promise<BiometricAvailability>;
  authenticate(options?: BiometricPromptOptions): Promise<boolean>;
}
```

## `createSupabaseAuthAdapter(config)`

Import from `offline-auth/supabase`.

Wraps a Supabase client as an `AuthAdapter`.

### Generic shape

```ts
createSupabaseAuthAdapter<
  TAuthMetadata,
  TAppMetadata,
  TProfileUpdate
>()
```

### Config

```ts
interface CreateSupabaseAuthAdapterConfig {
  supabase: SupabaseLikeClient;
  getMagicLinkRedirectTo?: () => string;
}
```

### Supported callback shapes

The adapter can exchange URLs that contain:

- `access_token` and `refresh_token`
- `token_hash` and `type`
- PKCE `code`
- nested auth callback URLs embedded in another query parameter

### Supported operations

- `getSession`
- `refreshSession`
- `signOut`
- `sendMagicLink`
- `signInWithPassword`
- `signUp`
- `updateProfile`
- `exchangeUrl`
- `onSessionChange`

## `createExpoNetworkMonitor()`

Import from `offline-auth/network`.

Creates an Expo-native connectivity monitor backed by `expo-network`.

### Returns

```ts
interface NetworkMonitor {
  getCurrentState(): Promise<NetworkMonitorValue> | NetworkMonitorValue;
  subscribe?(
    callback: (snapshot: NetworkMonitorValue) => void,
  ): (() => void) | void;
}
```

## `defineNetworkMonitor(monitor)`

Import from `offline-auth/network`.

Helps you create a strongly-typed custom connectivity monitor for apps that do not want to use `expo-network`.

## `useOfflineAuthLinking(options?)`

Import from `offline-auth/linking`.

Connects Expo deep links to `auth.handleUrl(url)`.

### Behavior

- starts listening only when a magic link is actually pending
- can stop automatically when authentication succeeds
- checks startup URLs, initial URLs, and a delayed URL path for Expo timing issues
- deduplicates the same URL within the running app session
- lets the provider suppress already-processed stale links across launches

### Options

```ts
interface OfflineAuthLinkingOptions {
  enabled?: boolean;
  stopWhenAuthenticated?: boolean;
  delayedCheckMs?: number;
  onHandled?(result: {
    source: "initial" | "event" | "delayed";
    url: string | null;
    handled: boolean;
  }): void;
  onError?(
    error: unknown,
    context: {
      source: "initial" | "event" | "delayed";
      url: string | null;
    },
  ): void;
}
```

### Returns

```ts
interface OfflineAuthLinkingController {
  isListening: boolean;
  processUrl(
    url: string,
    source?: "initial" | "event" | "delayed",
  ): Promise<boolean>;
}
```

## `OfflineAuthProvider`

### Props

```ts
interface OfflineAuthProviderProps {
  adapter: AuthAdapter;
  storage: StorageAdapter;
  storageKey: string;
  biometricLock?: BiometricLock;
  networkMonitor?: NetworkMonitor;
  config?: OfflineAuthConfig;
  children: React.ReactNode;
}
```

### `OfflineAuthConfig`

```ts
interface OfflineAuthConfig {
  keepSignedInOffline?: boolean;
  biometric?: Partial<BiometricLockPreferences>;
}
```

## `useOfflineAuth()`

You can call `useOfflineAuth()` directly, or provide explicit generic types for stronger app-level inference.

```ts
const auth = useOfflineAuth<
  Session,
  NormalizedAuthUser<MyUserMetadata>,
  MyProfileUpdate,
  MyMagicLinkMetadata,
  MySignUpMetadata
>();
```

### State

```ts
interface OfflineAuthState<TSession, TUser> {
  status: "booting" | "authenticated" | "unauthenticated";
  provider: string;
  session: TSession | null;
  user: TUser | null;
  sessionSource: "provider" | "snapshot" | "none";
  isAuthenticated: boolean;
  isLocked: boolean;
  isAwaitingAuthLink: boolean;
  isProcessingLink: boolean;
  isUsingOfflineSnapshot: boolean;
  lastError: string | null;
  lastSyncedAt: number | null;
  biometric: BiometricState;
  network: NetworkState;
}
```

### `NetworkState`

```ts
interface NetworkState {
  isOnline: boolean | null;
  isInternetReachable: boolean | null;
  connectionType: string | null;
  source: "monitor" | "browser" | "unknown";
  checkedAt: number | null;
}
```

### Actions

```ts
interface OfflineAuthContextValue<
  TSession,
  TUser,
  TProfileUpdate,
  TMagicLinkMetadata,
  TSignUpMetadata
> extends OfflineAuthState<TSession, TUser> {
  refresh(): Promise<void>;
  signOut(): Promise<void>;
  sendMagicLink(input: MagicLinkPayload<TMagicLinkMetadata>): Promise<void>;
  signInWithPassword(input: PasswordSignInPayload): Promise<void>;
  signUp(input: SignUpPayload<TSignUpMetadata>): Promise<void>;
  updateProfile(input: TProfileUpdate): Promise<void>;
  handleUrl(url: string): Promise<boolean>;
  lock(): Promise<void>;
  unlock(options?: BiometricPromptOptions): Promise<boolean>;
  enableBiometricLock(
    options?: Partial<BiometricLockPreferences>,
  ): Promise<BiometricAvailability>;
  disableBiometricLock(): Promise<void>;
}
```

## `defineAuthAdapter(adapter)`

Import from `offline-auth`.

A tiny helper that preserves type inference when you are building a custom auth adapter for another backend.
