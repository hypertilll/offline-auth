# `offline-auth`

Offline-first auth primitives for Expo apps.

`offline-auth` is built around a simple idea: the app should keep its auth UX stable even when the network is not. The package stores a secure local snapshot of the last good session, keeps the React auth surface consistent across native and web, and makes deep-link auth and biometric app lock feel like part of one system instead of several disconnected utilities.

Supabase is the first-class provider today, but the package is adapter-based so the same React surface can be reused in a notebook app, a team workspace, or any future Expo app with a different backend.

## What It Gives You

- secure native persistence with `expo-secure-store`
- web persistence with `localStorage` and an in-memory fallback when browser storage is blocked
- offline auth snapshot restore so users can stay locally signed in between reconnects
- optional biometric app lock with `expo-local-authentication`
- optional connectivity tracking with `expo-network`
- package-owned Expo deep-link handling through `useOfflineAuthLinking()`
- stale-link suppression, expired-link messaging, and link-processing state for magic-link UX
- a typed React auth context instead of provider-specific auth code spread across the app

## Installation

```sh
npm install offline-auth
```

Optional peer dependencies depend on which helpers you use:

```sh
npm install @supabase/supabase-js expo-linking expo-secure-store expo-network expo-local-authentication
```

## Quick Start

```ts
import { OfflineAuthProvider } from "offline-auth";
import { createSupabaseAuthAdapter } from "offline-auth/supabase";
import { createUniversalExpoStorage } from "offline-auth/storage";
import { createExpoNetworkMonitor } from "offline-auth/network";
import { createExpoBiometricLock } from "offline-auth/biometric";
import { useOfflineAuthLinking } from "offline-auth/linking";

const authStorage = createUniversalExpoStorage();
const networkMonitor = createExpoNetworkMonitor();

const adapter = createSupabaseAuthAdapter({
  supabase,
  getMagicLinkRedirectTo: () => "notebook:///auth/callback",
});

function AuthLinkingBridge() {
  useOfflineAuthLinking({
    stopWhenAuthenticated: true,
  });

  return null;
}

export function Root() {
  return (
    <OfflineAuthProvider
      adapter={adapter}
      storage={authStorage}
      storageKey="notebook.offline-auth"
      networkMonitor={networkMonitor}
      biometricLock={createExpoBiometricLock({
        promptMessage: "Unlock Notebook",
      })}
      config={{
        keepSignedInOffline: true,
        biometric: {
          enabled: false,
          lockOnBackground: true,
          backgroundGracePeriodMs: 15_000,
          promptMessage: "Unlock Notebook",
        },
      }}
    >
      <AuthLinkingBridge />
      <App />
    </OfflineAuthProvider>
  );
}
```

## Auth-Link Lifecycle

`offline-auth` now treats email-link auth as a deliberate state machine instead of a passive listener:

1. `sendMagicLink()` sends the link and marks the session as `isAwaitingAuthLink`
2. `useOfflineAuthLinking()` only listens while a link is actually pending
3. `handleUrl()` flips the package into `isProcessingLink`
4. the processed URL is fingerprinted and persisted so stale links are ignored later
5. expired or invalid links are mapped to friendly `lastError` messages
6. once authenticated, the linking hook stops listening when `stopWhenAuthenticated` is enabled

That means a fresh install or normal unauthenticated app launch does not keep re-checking old deep links, and already-used links stop producing repeat errors.

## Offline and Network State

The hook exposes both transport state and auth fallback state:

```ts
const auth = useOfflineAuth();

const isOffline = auth.network.isOnline === false;
const isUsingOfflineSnapshot = auth.isUsingOfflineSnapshot;
const isProcessingLink = auth.isProcessingLink;
```

Use them together:

- `network.isOnline === false`: the device currently has no usable network
- `isUsingOfflineSnapshot === true`: the app is running from the last synced local auth snapshot
- `isProcessingLink === true`: a magic link is being exchanged right now

If a `networkMonitor` is configured, the provider will try to refresh a snapshot-backed session when connectivity comes back.

## Security Notes

- Passwords are never stored locally.
- Native storage keys are normalized to match SecureStore key restrictions.
- Large SecureStore payloads are chunked automatically so native storage warnings do not break persistence.
- The local snapshot keeps enough auth state to keep the UI signed in offline, but the upstream provider still owns the real session.
- Biometric lock is an app gate layered on top of auth, not a replacement for provider authentication.
- Web storage is inherently weaker than native secure storage, so the strongest guarantees are on iOS and Android.

## TypeScript-First Usage

The package is generic end-to-end, so each app can strongly type its user metadata, app metadata, magic-link metadata, sign-up payloads, and profile updates.

```ts
import {
  type JsonObject,
  type NormalizedAuthUser,
  useOfflineAuth as useOfflineAuthBase,
} from "offline-auth";

interface NotebookAuthMetadata extends JsonObject {
  display_name?: string;
  preferred_notebook?: string;
  theme?: string;
}

type NotebookAuthUser = NormalizedAuthUser<NotebookAuthMetadata>;

export function useOfflineAuth() {
  return useOfflineAuthBase<
    Session,
    NotebookAuthUser,
    NotebookAuthMetadata,
    NotebookAuthMetadata,
    NotebookAuthMetadata
  >();
}
```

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

## Documentation

Source docs live in the package and power the Docusaurus site:

- [Overview](./docs/intro.md)
- [Quickstart](./docs/quickstart.md)
- [Architecture](./docs/architecture.md)
- [Auth Links](./docs/linking.md)
- [Security and Storage](./docs/security-storage.md)
- [API Reference](./docs/API.md)

Run the docs site locally:

```sh
npm install --prefix website
npm run docs:dev
```

Build the static docs site:

```sh
npm run docs:build
```
