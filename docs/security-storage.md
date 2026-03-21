---
id: security-storage
title: Security and Storage
description: How offline-auth stores session state, handles SecureStore limits, and layers biometrics over provider auth.
---

# Security and Storage

`offline-auth` is built to be practical for modern mobile apps. It does not try to turn Expo into a hardware security module, but it does make careful choices about what is stored and how.

## Native storage

On iOS and Android, `createUniversalExpoStorage()` uses `expo-secure-store`.

Important details:

- keys are normalized so package-managed keys remain valid under SecureStore restrictions
- the default accessibility is `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`
- large values are chunked automatically before being written to SecureStore

That last point matters because provider session payloads can exceed native storage warning thresholds. Chunking keeps the storage path resilient without pushing that complexity into the app.

## Web storage

On web, the same helper uses:

- `window.localStorage` when available
- in-memory storage when browser storage is unavailable

This keeps the API surface the same across platforms, but web storage is still a weaker trust boundary than native secure storage.

## What the snapshot stores

The persisted auth snapshot can include:

- the provider name
- the raw provider session
- the normalized user
- access and refresh tokens when available
- session expiry when available
- the last successful sync time

The snapshot is there so the app can restore local auth state offline. It is not a stored password or a second authentication factor.

## What the package does not store

The package does not persist user passwords.

Password sign-in is supported as an action, but the password itself is not written to the package storage layer.

## Biometric lock model

Biometrics are treated as a local app gate.

That means:

- the session can stay authenticated while the app is locked
- unlocking reopens the current local session instead of creating a new one
- biometric prompts protect local access, not backend identity on their own

This is a better fit for real mobile usage than forcing a full sign-in every time the app backgrounds.

## Deep-link safety

The provider stores a fingerprint for the last processed auth URL. This helps avoid reprocessing an already-used or expired link after app restarts.

The linking hook also only listens while a link is actually pending, which reduces the chance of noisy stale callbacks affecting a normal app launch.
