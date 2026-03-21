---
id: linking
title: Auth Links
description: How offline-auth handles Expo auth links, stale callbacks, expired links, and loading state.
---

# Auth Links

Magic-link auth is one of the places where mobile auth flows often become noisy. `offline-auth` tries to make that flow predictable.

## The lifecycle

### 1. The app sends a link

```ts
await auth.sendMagicLink({
  email: "writer@example.com",
  metadata: {
    display_name: "Maya",
    preferred_notebook: "Research Journal",
  },
});
```

If the adapter supports magic links and the request succeeds, the provider marks the session as waiting for a callback:

- `isAwaitingAuthLink = true`
- `lastError = null`

### 2. Linking starts listening only when it matters

```tsx
useOfflineAuthLinking({
  stopWhenAuthenticated: true,
});
```

The linking hook does not continuously inspect deep links just because the user is signed out. It listens only when:

- linking is enabled
- a magic link is actually pending
- and, by default, the user is not already authenticated

That reduces stale-link noise on cold app launches.

### 3. The provider processes the callback

When a URL arrives, `handleUrl(url)` will:

1. fingerprint the URL
2. skip it if it was already processed before
3. set `isProcessingLink = true`
4. ask the adapter to exchange the URL
5. clear `isAwaitingAuthLink`
6. either authenticate the user or surface an error

## What counts as a valid Supabase callback

The built-in Supabase adapter can handle these callback shapes:

- `access_token` plus `refresh_token`
- `token_hash` plus `type`
- PKCE `code`
- wrapped dev-client URLs that contain the real callback URL inside another query parameter

## Expired and invalid links

Raw provider errors are mapped to calmer user-facing messages through `lastError`.

Examples:

- expired links
  - `This sign-in link has expired. Request a new one and try again.`
- already-used or invalid links
  - `This sign-in link is no longer valid. Request a new one and try again.`
- transient network failures
  - `We could not verify this sign-in link right now. Check your connection and try again.`

## Showing progress in the UI

Use `isProcessingLink` to show a loading state while the callback is being exchanged.

```tsx
if (auth.isProcessingLink) {
  return <LoadingScreen title="Signing you in" />;
}
```

This is especially helpful on mobile, where the user often returns from email to the app and needs visual confirmation that something is happening.

## Preventing repeated link errors

The provider stores a fingerprint for the last processed auth URL. That means:

- a link that already succeeded will not be reprocessed again
- a link that already failed as expired or invalid will not keep throwing the same error on later launches
- once the user signs out and requests a new link, the package clears the old pending state and waits for the next callback

## Recommended native redirect format

For native Expo apps, prefer a stable callback URL like:

```ts
"notebook:///auth/callback"
```

The triple slash keeps `auth/callback` in the path. A double-slash URL like `notebook://auth/callback` would treat `auth` as the host instead.
