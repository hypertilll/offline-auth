---
id: quickstart
title: Quickstart
description: Set up offline-auth in an Expo app with Supabase, secure storage, deep links, and optional biometrics.
---

# Quickstart

This setup gives you:

- secure native persistence
- offline snapshot restore
- deep-link auth handling
- optional reconnect tracking
- optional biometric app lock

## 1. Install the package and peer dependencies

```sh
npm install offline-auth
npm install @supabase/supabase-js expo-linking expo-secure-store expo-network expo-local-authentication
```

## 2. Create your shared storage and Supabase client

```ts
import { createClient } from "@supabase/supabase-js";
import { createUniversalExpoStorage } from "offline-auth/storage";

const authStorage = createUniversalExpoStorage();

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: authStorage,
    storageKey: "notebook.supabase.auth",
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
```

## 3. Wrap Supabase in the adapter

```ts
import { createSupabaseAuthAdapter } from "offline-auth/supabase";

export const adapter = createSupabaseAuthAdapter({
  supabase,
  getMagicLinkRedirectTo: () => "notebook:///auth/callback",
});
```

Use a stable app callback URL for native builds. Triple-slash URLs like `notebook:///auth/callback` keep `auth/callback` in the path instead of treating `auth` as the host.

## 4. Mount the provider

```tsx
import { OfflineAuthProvider } from "offline-auth";
import { createExpoBiometricLock } from "offline-auth/biometric";
import { createExpoNetworkMonitor } from "offline-auth/network";

const networkMonitor = createExpoNetworkMonitor();
const biometricLock = createExpoBiometricLock({
  promptMessage: "Unlock Notebook",
});

export function Root() {
  return (
    <OfflineAuthProvider
      adapter={adapter}
      storage={authStorage}
      storageKey="notebook.offline-auth"
      networkMonitor={networkMonitor}
      biometricLock={biometricLock}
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

## 5. Hand deep links to the package

```tsx
import { useOfflineAuthLinking } from "offline-auth/linking";

function AuthLinkingBridge() {
  useOfflineAuthLinking({
    stopWhenAuthenticated: true,
  });

  return null;
}
```

The package handles:

- startup URL checks
- Expo link events
- delayed dev-client rechecks
- duplicate URL suppression
- stopping the listener once the user is signed in

## 6. Use the hook in your UI

```tsx
import { useOfflineAuth } from "offline-auth";

function SignInScreen() {
  const auth = useOfflineAuth();

  const sendLink = async () => {
    await auth.sendMagicLink({
      email: "writer@example.com",
      metadata: {
        display_name: "Maya",
        preferred_notebook: "Research Journal",
      },
    });
  };

  if (auth.isProcessingLink) {
    return <Text>Signing you in...</Text>;
  }

  return (
    <>
      {auth.lastError ? <Text>{auth.lastError}</Text> : null}
      <Button title="Email me a sign-in link" onPress={sendLink} />
    </>
  );
}
```

## 7. Track offline state

```ts
const auth = useOfflineAuth();

const isOffline = auth.network.isOnline === false;
const isUsingOfflineSnapshot = auth.isUsingOfflineSnapshot;
```

A common pattern is:

- show an offline banner when `network.isOnline === false`
- keep the user in the app if `isUsingOfflineSnapshot === true`
- refresh notes and sync state once the device reconnects
