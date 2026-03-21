---
id: architecture
title: Architecture
description: How offline-auth composes adapters, persistence, deep links, biometrics, and reconnect refresh into one auth flow.
---

# Architecture

`offline-auth` keeps the public API small, but there are a few layers working together underneath.

## 1. Auth adapter

The adapter is the provider boundary. It turns a backend-specific client into a common contract that can:

- fetch the current session
- normalize a user object
- refresh or sign out
- send magic links, sign in with password, sign up, and update the profile when supported
- exchange a deep-link callback URL into a session when supported
- notify the provider when auth state changes

That boundary is what keeps the React auth surface stable even when the backend changes.

## 2. Session persistence

The provider writes a persisted auth snapshot with:

- the provider name
- the last known session
- the normalized user
- access and refresh tokens when the adapter exposes them
- token expiry when available
- `lastSyncedAt`

This snapshot is what lets the provider restore a local authenticated state while offline.

## 3. Auth-link persistence

Deep-link auth has its own small persisted state:

- `awaitingLink`
  - set after `sendMagicLink()` succeeds
- `lastProcessedFingerprint`
  - the most recent processed callback fingerprint

That extra state is what prevents already-used or stale email links from being retried every time the app launches.

## 4. Provider bootstrap

On startup the provider:

1. loads biometric preferences and auth-link state
2. loads any persisted snapshot
3. asks the adapter for the live provider session
4. applies the provider session if present
5. otherwise falls back to the snapshot if offline sign-in is enabled
6. finally settles into `authenticated` or `unauthenticated`

The bootstrap path also guards against late provider results overwriting a session that arrived from a freshly processed email link.

## 5. Linking bridge

`useOfflineAuthLinking()` is intentionally separate from the provider so each app can decide where to mount it, but the hook is package-owned.

The hook:

- activates only when `isAwaitingAuthLink` is true
- can stop automatically after authentication
- checks the startup URL, initial URL, and a delayed URL path for Expo timing issues
- deduplicates the same URL within a running session
- defers the actual exchange to `auth.handleUrl(url)`

## 6. Reconnect refresh

When a `networkMonitor` is present, the provider normalizes the monitor snapshot and watches for transitions from offline to online.

If the app is currently running from an offline snapshot, reconnect can trigger a session refresh so the provider moves back to a live session without forcing the user to sign in again.

## 7. Biometric app gate

Biometric lock is layered on top of auth, not inside the auth provider itself.

That means:

- the user can remain authenticated while the app is locked
- backgrounding can trigger a lock after a grace period
- unlocking does not recreate a session; it simply reopens the existing one

This model keeps the mental split clear: provider auth proves identity to the backend, while biometrics protect local access to an already-authenticated session.
