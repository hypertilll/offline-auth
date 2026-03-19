"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSupabaseAuthAdapter = createSupabaseAuthAdapter;
function normalizeUser(user) {
    var _a, _b, _c;
    if (!user) {
        return null;
    }
    const userMetadata = ((_a = user.user_metadata) !== null && _a !== void 0 ? _a : {});
    const appMetadata = ((_b = user.app_metadata) !== null && _b !== void 0 ? _b : {});
    const displayName = (typeof userMetadata.name === 'string' && userMetadata.name) ||
        (typeof userMetadata.full_name === 'string' && userMetadata.full_name) ||
        user.email ||
        null;
    const phone = (typeof user.phone === 'string' && user.phone) ||
        (typeof userMetadata.phone === 'string' && userMetadata.phone) ||
        null;
    return {
        id: user.id,
        email: (_c = user.email) !== null && _c !== void 0 ? _c : null,
        phone,
        displayName,
        userMetadata,
        appMetadata,
        raw: user,
    };
}
function getUrlParams(url) {
    var _a;
    const params = new URLSearchParams();
    const appendParams = (value) => {
        if (!value) {
            return;
        }
        const normalizedValue = value.replace(/^[?#]/, '');
        if (!normalizedValue) {
            return;
        }
        const nextParams = new URLSearchParams(normalizedValue);
        nextParams.forEach((entryValue, entryKey) => {
            params.set(entryKey, entryValue);
        });
    };
    try {
        const parsedUrl = new URL(url);
        appendParams(parsedUrl.search);
        appendParams(parsedUrl.hash);
        return params;
    }
    catch {
        appendParams((_a = url.split('?')[1]) === null || _a === void 0 ? void 0 : _a.split('#')[0]);
        appendParams(url.split('#')[1]);
        return params;
    }
}
function isOtpType(value) {
    return (value === 'signup' ||
        value === 'magiclink' ||
        value === 'recovery' ||
        value === 'invite' ||
        value === 'email_change' ||
        value === 'email');
}
function extractSessionTokens(url) {
    var _a, _b, _c, _d, _e;
    const params = getUrlParams(url);
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (accessToken && refreshToken) {
        return {
            access_token: accessToken,
            refresh_token: refreshToken,
        };
    }
    const tokenHash = params.get('token_hash');
    const otpType = params.get('type');
    if (tokenHash && isOtpType(otpType)) {
        return {
            token_hash: tokenHash,
            type: otpType,
        };
    }
    const authCode = params.get('code');
    if (authCode) {
        return {
            code: authCode,
        };
    }
    const nestedUrl = (_e = (_d = (_c = (_b = (_a = params.get('url')) !== null && _a !== void 0 ? _a : params.get('link')) !== null && _b !== void 0 ? _b : params.get('redirect_to')) !== null && _c !== void 0 ? _c : params.get('redirect_url')) !== null && _d !== void 0 ? _d : params.get('redirectUrl')) !== null && _e !== void 0 ? _e : null;
    if (nestedUrl) {
        const decodedUrl = (() => {
            try {
                return decodeURIComponent(nestedUrl);
            }
            catch {
                return nestedUrl;
            }
        })();
        if (decodedUrl !== url) {
            return extractSessionTokens(decodedUrl);
        }
    }
    return null;
}
async function unwrapSession(promise) {
    const { data, error } = await promise;
    if (error) {
        throw error;
    }
    return data.session;
}
function createSupabaseAuthAdapter(config) {
    const { supabase, getMagicLinkRedirectTo } = config;
    return {
        provider: 'supabase',
        capabilities: {
            magicLink: true,
            password: true,
            signUp: true,
            deepLinks: true,
            updateProfile: true,
            refresh: true,
        },
        async getSession() {
            return unwrapSession(supabase.auth.getSession());
        },
        getUser(session) {
            var _a;
            return normalizeUser((_a = session === null || session === void 0 ? void 0 : session.user) !== null && _a !== void 0 ? _a : null);
        },
        getAccessToken(session) {
            var _a;
            return (_a = session === null || session === void 0 ? void 0 : session.access_token) !== null && _a !== void 0 ? _a : null;
        },
        getRefreshToken(session) {
            var _a;
            return (_a = session === null || session === void 0 ? void 0 : session.refresh_token) !== null && _a !== void 0 ? _a : null;
        },
        getExpiresAt(session) {
            var _a;
            return (_a = session === null || session === void 0 ? void 0 : session.expires_at) !== null && _a !== void 0 ? _a : null;
        },
        onSessionChange(callback) {
            const { data: { subscription }, } = supabase.auth.onAuthStateChange((event, session) => {
                const changeEvent = {
                    type: event,
                    session,
                };
                callback(changeEvent);
            });
            return () => subscription.unsubscribe();
        },
        async signOut() {
            const { error } = await supabase.auth.signOut();
            if (error) {
                throw error;
            }
        },
        async refreshSession() {
            return unwrapSession(supabase.auth.refreshSession());
        },
        async exchangeUrl(url) {
            const payload = extractSessionTokens(url);
            if (!payload) {
                return null;
            }
            if ('access_token' in payload) {
                return unwrapSession(supabase.auth.setSession(payload));
            }
            if ('code' in payload) {
                if (!supabase.auth.exchangeCodeForSession) {
                    throw new Error('Supabase client does not support auth code exchange.');
                }
                return unwrapSession(supabase.auth.exchangeCodeForSession(payload.code));
            }
            return unwrapSession(supabase.auth.verifyOtp({
                token_hash: payload.token_hash,
                type: payload.type,
            }));
        },
        async sendMagicLink(payload) {
            var _a;
            const redirectTo = (_a = payload.redirectTo) !== null && _a !== void 0 ? _a : getMagicLinkRedirectTo === null || getMagicLinkRedirectTo === void 0 ? void 0 : getMagicLinkRedirectTo();
            const { error } = await supabase.auth.signInWithOtp({
                email: payload.email.trim().toLowerCase(),
                options: {
                    data: payload.metadata,
                    emailRedirectTo: redirectTo,
                    shouldCreateUser: payload.shouldCreateUser,
                },
            });
            if (error) {
                throw error;
            }
        },
        async signInWithPassword(payload) {
            return unwrapSession(supabase.auth.signInWithPassword({
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
            }));
        },
        async signUp(payload) {
            var _a;
            const redirectTo = (_a = payload.redirectTo) !== null && _a !== void 0 ? _a : getMagicLinkRedirectTo === null || getMagicLinkRedirectTo === void 0 ? void 0 : getMagicLinkRedirectTo();
            return unwrapSession(supabase.auth.signUp({
                email: payload.email.trim().toLowerCase(),
                password: payload.password,
                options: {
                    data: payload.metadata,
                    emailRedirectTo: redirectTo,
                },
            }));
        },
        async updateProfile(payload) {
            const { data, error } = await supabase.auth.updateUser({
                data: payload,
            });
            if (error) {
                throw error;
            }
            return normalizeUser(data.user);
        },
    };
}
