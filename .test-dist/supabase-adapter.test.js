"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const { createSupabaseAuthAdapter } = require('../dist/providers/supabase.js');
function createUser(overrides = {}) {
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
    };
}
function createSession(overrides = {}) {
    return {
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        expires_in: 3600,
        expires_at: 1900000000,
        token_type: 'bearer',
        user: createUser(),
        ...overrides,
    };
}
function createSupabaseMock() {
    const calls = {
        setSession: [],
        verifyOtp: [],
        exchangeCodeForSession: [],
        signInWithOtp: [],
        signInWithPassword: [],
        signUp: [],
        updateUser: [],
    };
    const session = createSession();
    let unsubscribeCalled = false;
    let authStateChangeCallback = null;
    const supabase = {
        auth: {
            async getSession() {
                return { data: { session }, error: null };
            },
            onAuthStateChange(callback) {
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
            async setSession(tokens) {
                calls.setSession.push(tokens);
                return { data: { session }, error: null };
            },
            async exchangeCodeForSession(authCode) {
                calls.exchangeCodeForSession.push(authCode);
                return { data: { session }, error: null };
            },
            async signInWithOtp(args) {
                calls.signInWithOtp.push(args);
                return { error: null };
            },
            async signInWithPassword(args) {
                calls.signInWithPassword.push(args);
                return { data: { session }, error: null };
            },
            async signUp(args) {
                calls.signUp.push(args);
                return { data: { session }, error: null };
            },
            async updateUser(args) {
                calls.updateUser.push(args);
                return {
                    data: {
                        user: createUser({
                            user_metadata: {
                                name: 'Grace Booker',
                                phone: '+254711111111',
                            },
                        }),
                    },
                    error: null,
                };
            },
            async verifyOtp(args) {
                calls.verifyOtp.push(args);
                return { data: { session }, error: null };
            },
        },
    };
    return {
        calls,
        session,
        supabase,
        emitAuthStateChange(event, currentSession) {
            authStateChangeCallback === null || authStateChangeCallback === void 0 ? void 0 : authStateChangeCallback(event, currentSession);
        },
        wasUnsubscribed() {
            return unsubscribeCalled;
        },
    };
}
(0, node_test_1.test)('normalizes the provider user into the shared auth user shape', () => {
    const { session, supabase } = createSupabaseMock();
    const adapter = createSupabaseAuthAdapter({
        supabase,
    });
    const user = adapter.getUser(session);
    strict_1.default.deepEqual(user, {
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
(0, node_test_1.test)('lowercases and trims password sign-in emails', async () => {
    var _a;
    const { calls, session, supabase } = createSupabaseMock();
    const adapter = createSupabaseAuthAdapter({
        supabase,
    });
    const nextSession = await ((_a = adapter.signInWithPassword) === null || _a === void 0 ? void 0 : _a.call(adapter, {
        email: '  OWNER@SHOP.COM ',
        password: 'super-secret',
    }));
    strict_1.default.equal(nextSession, session);
    strict_1.default.deepEqual(calls.signInWithPassword, [
        {
            email: 'owner@shop.com',
            password: 'super-secret',
        },
    ]);
});
(0, node_test_1.test)('sends magic links with fallback redirects and metadata', async () => {
    var _a;
    const { calls, supabase } = createSupabaseMock();
    const adapter = createSupabaseAuthAdapter({
        supabase,
        getMagicLinkRedirectTo: () => 'hypertill://auth/callback',
    });
    await ((_a = adapter.sendMagicLink) === null || _a === void 0 ? void 0 : _a.call(adapter, {
        email: '  OWNER@SHOP.COM ',
        metadata: {
            name: 'Ada Shopkeeper',
        },
        shouldCreateUser: true,
    }));
    strict_1.default.deepEqual(calls.signInWithOtp, [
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
(0, node_test_1.test)('exchanges callback urls using either tokens or otp hashes', async () => {
    var _a, _b;
    const tokenFlow = createSupabaseMock();
    const tokenAdapter = createSupabaseAuthAdapter({
        supabase: tokenFlow.supabase,
    });
    const tokenSession = await ((_a = tokenAdapter.exchangeUrl) === null || _a === void 0 ? void 0 : _a.call(tokenAdapter, 'hypertill://auth/callback#access_token=new-access&refresh_token=new-refresh'));
    strict_1.default.equal(tokenSession, tokenFlow.session);
    strict_1.default.deepEqual(tokenFlow.calls.setSession, [
        {
            access_token: 'new-access',
            refresh_token: 'new-refresh',
        },
    ]);
    const otpFlow = createSupabaseMock();
    const otpAdapter = createSupabaseAuthAdapter({
        supabase: otpFlow.supabase,
    });
    const otpSession = await ((_b = otpAdapter.exchangeUrl) === null || _b === void 0 ? void 0 : _b.call(otpAdapter, 'hypertill://auth/callback?token_hash=hash-123&type=magiclink'));
    strict_1.default.equal(otpSession, otpFlow.session);
    strict_1.default.deepEqual(otpFlow.calls.verifyOtp, [
        {
            token_hash: 'hash-123',
            type: 'magiclink',
        },
    ]);
});
(0, node_test_1.test)('exchanges wrapped callback urls and pkce auth codes', async () => {
    var _a, _b;
    const wrappedFlow = createSupabaseMock();
    const wrappedAdapter = createSupabaseAuthAdapter({
        supabase: wrappedFlow.supabase,
    });
    const wrappedSession = await ((_a = wrappedAdapter.exchangeUrl) === null || _a === void 0 ? void 0 : _a.call(wrappedAdapter, 'exp+hyperbooks://expo-development-client/?url=' +
        encodeURIComponent('hyperbooks:///auth/callback?token_hash=wrapped-hash&type=magiclink')));
    strict_1.default.equal(wrappedSession, wrappedFlow.session);
    strict_1.default.deepEqual(wrappedFlow.calls.verifyOtp, [
        {
            token_hash: 'wrapped-hash',
            type: 'magiclink',
        },
    ]);
    const codeFlow = createSupabaseMock();
    const codeAdapter = createSupabaseAuthAdapter({
        supabase: codeFlow.supabase,
    });
    const codeSession = await ((_b = codeAdapter.exchangeUrl) === null || _b === void 0 ? void 0 : _b.call(codeAdapter, 'hyperbooks:///auth/callback?code=pkce-code-123'));
    strict_1.default.equal(codeSession, codeFlow.session);
    strict_1.default.deepEqual(codeFlow.calls.exchangeCodeForSession, ['pkce-code-123']);
});
(0, node_test_1.test)('updates profiles and forwards auth state changes', async () => {
    var _a, _b;
    const { calls, emitAuthStateChange, session, supabase, wasUnsubscribed } = createSupabaseMock();
    const adapter = createSupabaseAuthAdapter({
        supabase,
    });
    const events = [];
    const stopListening = (_a = adapter.onSessionChange) === null || _a === void 0 ? void 0 : _a.call(adapter, (event) => {
        events.push(event);
    });
    const updatedUser = await ((_b = adapter.updateProfile) === null || _b === void 0 ? void 0 : _b.call(adapter, {
        name: 'Grace Booker',
        phone: '+254711111111',
    }));
    emitAuthStateChange('SIGNED_IN', session);
    stopListening === null || stopListening === void 0 ? void 0 : stopListening();
    strict_1.default.deepEqual(calls.updateUser, [
        {
            data: {
                name: 'Grace Booker',
                phone: '+254711111111',
            },
        },
    ]);
    strict_1.default.deepEqual(updatedUser, {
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
            },
        }),
    });
    strict_1.default.deepEqual(events, [
        {
            type: 'SIGNED_IN',
            session,
        },
    ]);
    strict_1.default.equal(wasUnsubscribed(), true);
});
