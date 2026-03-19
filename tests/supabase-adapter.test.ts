import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Session, User } from '@supabase/supabase-js';

const { createSupabaseAuthAdapter } =
  require('../dist/providers/supabase.js') as typeof import('../dist/providers/supabase.js');

type TestMetadata = {
  name?: string;
  full_name?: string;
  phone?: string;
};

type TestAppMetadata = {
  role?: string;
};

type TestProfileUpdate = {
  name?: string;
  phone?: string;
};

function createUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    aud: 'authenticated',
    app_metadata: {
      role: 'owner',
    },
    user_metadata: {
      name: 'Ada Shopkeeper',
      phone: '+254700000000',
    },
    created_at: '2026-01-01T00:00:00.000Z',
    email: 'owner@shop.com',
    phone: null,
    ...overrides,
  } as User;
}

function createSession(overrides: Partial<Session> = {}): Session {
  return {
    access_token: 'access-token',
    refresh_token: 'refresh-token',
    expires_in: 3600,
    expires_at: 1_900_000_000,
    token_type: 'bearer',
    user: createUser(),
    ...overrides,
  } as Session;
}

function createSupabaseMock() {
  const calls = {
    setSession: [] as Array<{ access_token: string; refresh_token: string }>,
    verifyOtp: [] as Array<{ token_hash: string; type: string }>,
    exchangeCodeForSession: [] as string[],
    signInWithOtp: [] as Array<{
      email: string;
      options?: {
        data?: TestMetadata;
        emailRedirectTo?: string;
        shouldCreateUser?: boolean;
      };
    }>,
    signInWithPassword: [] as Array<{ email: string; password: string }>,
    signUp: [] as Array<{
      email: string;
      password: string;
      options?: {
        data?: TestMetadata;
        emailRedirectTo?: string;
      };
    }>,
    updateUser: [] as Array<{ data: TestProfileUpdate }>,
  };

  const session = createSession();
  let unsubscribeCalled = false;
  let authStateChangeCallback:
    | ((event: string, currentSession: Session | null) => void)
    | null = null;

  const supabase = {
    auth: {
      async getSession() {
        return { data: { session }, error: null };
      },
      onAuthStateChange(callback: (event: string, currentSession: Session | null) => void) {
        authStateChangeCallback = callback;

        return {
          data: {
            subscription: {
              unsubscribe() {
                unsubscribeCalled = true;
              },
            },
          },
        };
      },
      async signOut() {
        return { error: null };
      },
      async refreshSession() {
        return { data: { session }, error: null };
      },
      async setSession(tokens: { access_token: string; refresh_token: string }) {
        calls.setSession.push(tokens);
        return { data: { session }, error: null };
      },
      async exchangeCodeForSession(authCode: string) {
        calls.exchangeCodeForSession.push(authCode);
        return { data: { session }, error: null };
      },
      async signInWithOtp(args: {
        email: string;
        options?: {
          data?: TestMetadata;
          emailRedirectTo?: string;
          shouldCreateUser?: boolean;
        };
      }) {
        calls.signInWithOtp.push(args);
        return { error: null };
      },
      async signInWithPassword(args: { email: string; password: string }) {
        calls.signInWithPassword.push(args);
        return { data: { session }, error: null };
      },
      async signUp(args: {
        email: string;
        password: string;
        options?: {
          data?: TestMetadata;
          emailRedirectTo?: string;
        };
      }) {
        calls.signUp.push(args);
        return { data: { session }, error: null };
      },
      async updateUser(args: { data: TestProfileUpdate }) {
        calls.updateUser.push(args);
        return {
          data: {
            user: createUser({
              user_metadata: {
                name: 'Grace Booker',
                phone: '+254711111111',
              } as User['user_metadata'],
            }),
          },
          error: null,
        };
      },
      async verifyOtp(args: { token_hash: string; type: string }) {
        calls.verifyOtp.push(args);
        return { data: { session }, error: null };
      },
    },
  };

  return {
    calls,
    session,
    supabase,
    emitAuthStateChange(event: string, currentSession: Session | null) {
      authStateChangeCallback?.(event, currentSession);
    },
    wasUnsubscribed() {
      return unsubscribeCalled;
    },
  };
}

test('normalizes the provider user into the shared auth user shape', () => {
  const { session, supabase } = createSupabaseMock();
  const adapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase,
  });

  const user = adapter.getUser(session);

  assert.deepEqual(user, {
    id: 'user-1',
    email: 'owner@shop.com',
    phone: '+254700000000',
    displayName: 'Ada Shopkeeper',
    userMetadata: {
      name: 'Ada Shopkeeper',
      phone: '+254700000000',
    },
    appMetadata: {
      role: 'owner',
    },
    raw: session.user,
  });
});

test('lowercases and trims password sign-in emails', async () => {
  const { calls, session, supabase } = createSupabaseMock();
  const adapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase,
  });

  const nextSession = await adapter.signInWithPassword?.({
    email: '  OWNER@SHOP.COM ',
    password: 'super-secret',
  });

  assert.equal(nextSession, session);
  assert.deepEqual(calls.signInWithPassword, [
    {
      email: 'owner@shop.com',
      password: 'super-secret',
    },
  ]);
});

test('sends magic links with fallback redirects and metadata', async () => {
  const { calls, supabase } = createSupabaseMock();
  const adapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase,
    getMagicLinkRedirectTo: () => 'hypertill://auth/callback',
  });

  await adapter.sendMagicLink?.({
    email: '  OWNER@SHOP.COM ',
    metadata: {
      name: 'Ada Shopkeeper',
    },
    shouldCreateUser: true,
  });

  assert.deepEqual(calls.signInWithOtp, [
    {
      email: 'owner@shop.com',
      options: {
        data: {
          name: 'Ada Shopkeeper',
        },
        emailRedirectTo: 'hypertill://auth/callback',
        shouldCreateUser: true,
      },
    },
  ]);
});

test('exchanges callback urls using either tokens or otp hashes', async () => {
  const tokenFlow = createSupabaseMock();
  const tokenAdapter = createSupabaseAuthAdapter<
    TestMetadata,
    TestAppMetadata,
    TestProfileUpdate
  >({
    supabase: tokenFlow.supabase,
  });

  const tokenSession = await tokenAdapter.exchangeUrl?.(
    'hypertill://auth/callback#access_token=new-access&refresh_token=new-refresh',
  );

  assert.equal(tokenSession, tokenFlow.session);
  assert.deepEqual(tokenFlow.calls.setSession, [
    {
      access_token: 'new-access',
      refresh_token: 'new-refresh',
    },
  ]);

  const otpFlow = createSupabaseMock();
  const otpAdapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase: otpFlow.supabase,
  });

  const otpSession = await otpAdapter.exchangeUrl?.(
    'hypertill://auth/callback?token_hash=hash-123&type=magiclink',
  );

  assert.equal(otpSession, otpFlow.session);
  assert.deepEqual(otpFlow.calls.verifyOtp, [
    {
      token_hash: 'hash-123',
      type: 'magiclink',
    },
  ]);
});

test('exchanges wrapped callback urls and pkce auth codes', async () => {
  const wrappedFlow = createSupabaseMock();
  const wrappedAdapter = createSupabaseAuthAdapter<
    TestMetadata,
    TestAppMetadata,
    TestProfileUpdate
  >({
    supabase: wrappedFlow.supabase,
  });

  const wrappedSession = await wrappedAdapter.exchangeUrl?.(
    'exp+hyperbooks://expo-development-client/?url=' +
      encodeURIComponent('hyperbooks:///auth/callback?token_hash=wrapped-hash&type=magiclink'),
  );

  assert.equal(wrappedSession, wrappedFlow.session);
  assert.deepEqual(wrappedFlow.calls.verifyOtp, [
    {
      token_hash: 'wrapped-hash',
      type: 'magiclink',
    },
  ]);

  const codeFlow = createSupabaseMock();
  const codeAdapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase: codeFlow.supabase,
  });

  const codeSession = await codeAdapter.exchangeUrl?.(
    'hyperbooks:///auth/callback?code=pkce-code-123',
  );

  assert.equal(codeSession, codeFlow.session);
  assert.deepEqual(codeFlow.calls.exchangeCodeForSession, ['pkce-code-123']);
});

test('updates profiles and forwards auth state changes', async () => {
  const { calls, emitAuthStateChange, session, supabase, wasUnsubscribed } = createSupabaseMock();
  const adapter = createSupabaseAuthAdapter<TestMetadata, TestAppMetadata, TestProfileUpdate>({
    supabase,
  });
  const events: Array<{ type: string; session: Session | null }> = [];

  const stopListening = adapter.onSessionChange?.((event) => {
    events.push(event);
  });
  const updatedUser = await adapter.updateProfile?.({
    name: 'Grace Booker',
    phone: '+254711111111',
  });

  emitAuthStateChange('SIGNED_IN', session);
  stopListening?.();

  assert.deepEqual(calls.updateUser, [
    {
      data: {
        name: 'Grace Booker',
        phone: '+254711111111',
      },
    },
  ]);
  assert.deepEqual(updatedUser, {
    id: 'user-1',
    email: 'owner@shop.com',
    phone: '+254711111111',
    displayName: 'Grace Booker',
    userMetadata: {
      name: 'Grace Booker',
      phone: '+254711111111',
    },
    appMetadata: {
      role: 'owner',
    },
    raw: createUser({
      user_metadata: {
        name: 'Grace Booker',
        phone: '+254711111111',
      } as User['user_metadata'],
    }),
  });
  assert.deepEqual(events, [
    {
      type: 'SIGNED_IN',
      session,
    },
  ]);
  assert.equal(wasUnsubscribed(), true);
});
