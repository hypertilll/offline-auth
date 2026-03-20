# API

## Package Entry Points

- `offline-auth`
  - `OfflineAuthProvider`, `useOfflineAuth`, `defineAuthAdapter`, shared types
- `offline-auth/supabase`
  - `createSupabaseAuthAdapter`
- `offline-auth/storage`
  - `createUniversalExpoStorage`
- `offline-auth/biometric`
  - `createExpoBiometricLock`
- `offline-auth/linking`
  - `useOfflineAuthLinking`
- `offline-auth/network`
  - `createExpoNetworkMonitor`, `defineNetworkMonitor`

## `createUniversalExpoStorage(options?)`

Import from `offline-auth/storage`.

Creates a storage adapter with this behavior:

- Native: `expo-secure-store`
- Web: `window.localStorage`
- Fallback: in-memory storage when browser storage is unavailable
- Native keys are normalized to SecureStore-safe characters automatically

### Returns

```ts
interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  isServer?: boolean;
}
```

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
  getCurrentState(): Promise<NetworkMonitorValue>;
  subscribe?(callback: (snapshot: NetworkMonitorValue) => void): (() => void) | void;
}
```

## `defineNetworkMonitor(monitor)`

Import from `offline-auth/network`.

Helps you create a strongly-typed custom connectivity monitor for apps that do not want to use `expo-network`.

## `useOfflineAuthLinking(options?)`

Import from `offline-auth/linking`.

Connects Expo deep links to `auth.handleUrl(url)` for you.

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
  onError?(error: unknown, context: {
    source: "initial" | "event" | "delayed";
    url: string | null;
  }): void;
}
```

### Returns

```ts
interface OfflineAuthLinkingController {
  isListening: boolean;
  processUrl(url: string, source?: "initial" | "event" | "delayed"): Promise<boolean>;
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
  enableBiometricLock(options?: Partial<BiometricLockPreferences>): Promise<BiometricAvailability>;
  disableBiometricLock(): Promise<void>;
}
```
