---
id: intro
title: Overview
slug: /
description: Offline-first auth primitives for Expo apps with typed adapters, secure persistence, and resilient deep-link flows.
---

# Overview

`offline-auth` is a small auth foundation for Expo applications that need to feel reliable on weak networks, shared devices, and real-world mobile flows.

It is designed around a few practical promises:

- keep the user locally signed in when the backend is temporarily unreachable
- make deep-link auth predictable instead of fragile
- work across native and web without splitting the auth surface
- stay strongly typed so each app can keep its own domain metadata
- let apps add biometric lock without rewriting their auth stack

Supabase is the most complete provider today, but the package is intentionally adapter-based so the same React context can support another backend later.

## Core Building Blocks

- `OfflineAuthProvider`
  - owns bootstrap, persistence, snapshot restore, link processing, biometric preferences, and reconnect refresh
- `useOfflineAuth()`
  - exposes the typed auth state and all auth actions
- `createSupabaseAuthAdapter()`
  - plugs Supabase into the shared auth contract
- `createUniversalExpoStorage()`
  - uses SecureStore on native, browser storage on web, and memory when browser storage is unavailable
- `useOfflineAuthLinking()`
  - connects Expo deep links to the provider only when a link is actually pending
- `createExpoNetworkMonitor()`
  - feeds online and reconnect state into the provider
- `createExpoBiometricLock()`
  - adds a native biometric gate on top of an authenticated session

## Where It Fits

This package is a good fit when your app needs one or more of these behaviors:

- a notebook app should keep the reader inside their notes even when the network drops
- the user should keep using the app offline after a successful sign-in
- email-link auth should work in Expo dev client and native builds
- already-processed links should stop firing repeat errors on later launches
- the app wants a loading state while a magic link is being exchanged
- fingerprints or Face ID should unlock an already-authenticated session
- multiple apps should share one auth foundation while keeping app-specific typing

## State Model

The provider exposes a state object that answers a few distinct questions:

- `status`
  - is the provider still booting, authenticated, or unauthenticated?
- `sessionSource`
  - is the current auth state coming from the live provider or an offline snapshot?
- `isAwaitingAuthLink`
  - has the app sent a magic link and is it waiting for the callback?
- `isProcessingLink`
  - is a deep link being exchanged right now?
- `isLocked`
  - is the session gated by biometrics?
- `network`
  - what does the app know about current connectivity?

That split is what makes it possible to show a calmer UI. A user can be authenticated, offline, running from a snapshot, and temporarily locked, all without collapsing everything into one generic loading flag.
