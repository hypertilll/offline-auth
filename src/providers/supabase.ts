import type { Session, User } from '@supabase/supabase-js';

import type {
  AuthAdapter,
  AuthChangeEvent,
  JsonObject,
  MagicLinkPayload,
  NormalizedAuthUser,
  PasswordSignInPayload,
  SignUpPayload,
} from '../types';

type SupabaseOtpType =
  | 'signup'
  | 'magiclink'
  | 'recovery'
  | 'invite'
  | 'email_change'
  | 'email';

type SupabaseLikeClient<
  TAuthMetadata extends JsonObject,
  TProfileUpdate extends JsonObject,
> = {
  auth: {
    getSession(): Promise<{ data: { session: Session | null }; error: Error | null }>;
    onAuthStateChange(
      callback: (event: string, session: Session | null) => void,
    ): {
      data: {
        subscription: {
          unsubscribe(): void;
        };
      };
    };
    signOut(): Promise<{ error: Error | null }>;
    refreshSession(): Promise<{ data: { session: Session | null }; error: Error | null }>;
    setSession(tokens: {
      access_token: string;
      refresh_token: string;
    }): Promise<{ data: { session: Session | null }; error: Error | null }>;
    exchangeCodeForSession?(
      authCode: string,
    ): Promise<{ data: { session: Session | null }; error: Error | null }>;
    signInWithOtp(args: {
      email: string;
      options?: {
        data?: TAuthMetadata;
        emailRedirectTo?: string;
        shouldCreateUser?: boolean;
      };
    }): Promise<{ error: Error | null }>;
    signInWithPassword(args: {
      email: string;
      password: string;
    }): Promise<{ data: { session: Session | null }; error: Error | null }>;
    signUp(args: {
      email: string;
      password: string;
      options?: {
        data?: TAuthMetadata;
        emailRedirectTo?: string;
      };
    }): Promise<{ data: { session: Session | null }; error: Error | null }>;
    updateUser(args: {
      data: TProfileUpdate;
    }): Promise<{ data: { user: User | null }; error: Error | null }>;
    verifyOtp(args: {
      token_hash: string;
      type: SupabaseOtpType;
    }): Promise<{ data: { session: Session | null }; error: Error | null }>;
  };
};

export type SupabaseAuthUser<
  TUserMetadata extends JsonObject = JsonObject,
  TAppMetadata extends JsonObject = JsonObject,
> = NormalizedAuthUser<TUserMetadata, TAppMetadata, User>;

function normalizeUser<
  TUserMetadata extends JsonObject,
  TAppMetadata extends JsonObject,
>(user: User | null): SupabaseAuthUser<TUserMetadata, TAppMetadata> | null {
  if (!user) {
    return null;
  }

  const userMetadata = (user.user_metadata ?? {}) as TUserMetadata;
  const appMetadata = (user.app_metadata ?? {}) as TAppMetadata;
  const displayName =
    (typeof userMetadata.name === 'string' && userMetadata.name) ||
    (typeof userMetadata.full_name === 'string' && userMetadata.full_name) ||
    user.email ||
    null;
  const phone =
    (typeof user.phone === 'string' && user.phone) ||
    (typeof userMetadata.phone === 'string' && userMetadata.phone) ||
    null;

  return {
    id: user.id,
    email: user.email ?? null,
    phone,
    displayName,
    userMetadata,
    appMetadata,
    raw: user,
  };
}

function getUrlParams(url: string): URLSearchParams {
  const params = new URLSearchParams();

  const appendParams = (value: string | undefined) => {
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
  } catch {
    appendParams(url.split('?')[1]?.split('#')[0]);
    appendParams(url.split('#')[1]);
    return params;
  }
}

function isOtpType(value: string | null): value is SupabaseOtpType {
  return (
    value === 'signup' ||
    value === 'magiclink' ||
    value === 'recovery' ||
    value === 'invite' ||
    value === 'email_change' ||
    value === 'email'
  );
}

function extractSessionTokens(url: string):
  | { access_token: string; refresh_token: string }
  | { token_hash: string; type: SupabaseOtpType }
  | { code: string }
  | null {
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

  const nestedUrl =
    params.get('url') ??
    params.get('link') ??
    params.get('redirect_to') ??
    params.get('redirect_url') ??
    params.get('redirectUrl') ??
    null;

  if (nestedUrl) {
    const decodedUrl = (() => {
      try {
        return decodeURIComponent(nestedUrl);
      } catch {
        return nestedUrl;
      }
    })();

    if (decodedUrl !== url) {
      return extractSessionTokens(decodedUrl);
    }
  }

  return null;
}

async function unwrapSession(
  promise: Promise<{ data: { session: Session | null }; error: Error | null }>,
): Promise<Session | null> {
  const { data, error } = await promise;
  if (error) {
    throw error;
  }

  return data.session;
}

export function createSupabaseAuthAdapter(config: {
  supabase: SupabaseLikeClient<JsonObject, JsonObject>;
  getMagicLinkRedirectTo?: () => string;
}): AuthAdapter<Session, SupabaseAuthUser>;
export function createSupabaseAuthAdapter<
  TAuthMetadata extends JsonObject = JsonObject,
  TAppMetadata extends JsonObject = JsonObject,
  TProfileUpdate extends JsonObject = Partial<TAuthMetadata> & JsonObject,
>(config: {
  supabase: SupabaseLikeClient<TAuthMetadata, TProfileUpdate>;
  getMagicLinkRedirectTo?: () => string;
}): AuthAdapter<
  Session,
  SupabaseAuthUser<TAuthMetadata, TAppMetadata>,
  TProfileUpdate,
  TAuthMetadata,
  TAuthMetadata
>;
export function createSupabaseAuthAdapter<
  TAuthMetadata extends JsonObject = JsonObject,
  TAppMetadata extends JsonObject = JsonObject,
  TProfileUpdate extends JsonObject = Partial<TAuthMetadata> & JsonObject,
>(config: {
  supabase: SupabaseLikeClient<TAuthMetadata, TProfileUpdate>;
  getMagicLinkRedirectTo?: () => string;
}): AuthAdapter<
  Session,
  SupabaseAuthUser<TAuthMetadata, TAppMetadata>,
  TProfileUpdate,
  TAuthMetadata,
  TAuthMetadata
> {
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
      return normalizeUser<TAuthMetadata, TAppMetadata>(session?.user ?? null);
    },

    getAccessToken(session) {
      return session?.access_token ?? null;
    },

    getRefreshToken(session) {
      return session?.refresh_token ?? null;
    },

    getExpiresAt(session) {
      return session?.expires_at ?? null;
    },

    onSessionChange(callback) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        const changeEvent: AuthChangeEvent<Session> = {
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

      return unwrapSession(
        supabase.auth.verifyOtp({
          token_hash: payload.token_hash,
          type: payload.type,
        }),
      );
    },

    async sendMagicLink(payload: MagicLinkPayload<TAuthMetadata>) {
      const redirectTo = payload.redirectTo ?? getMagicLinkRedirectTo?.();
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

    async signInWithPassword(payload: PasswordSignInPayload) {
      return unwrapSession(
        supabase.auth.signInWithPassword({
          email: payload.email.trim().toLowerCase(),
          password: payload.password,
        }),
      );
    },

    async signUp(payload: SignUpPayload<TAuthMetadata>) {
      const redirectTo = payload.redirectTo ?? getMagicLinkRedirectTo?.();
      return unwrapSession(
        supabase.auth.signUp({
          email: payload.email.trim().toLowerCase(),
          password: payload.password,
          options: {
            data: payload.metadata,
            emailRedirectTo: redirectTo,
          },
        }),
      );
    },

    async updateProfile(payload: TProfileUpdate) {
      const { data, error } = await supabase.auth.updateUser({
        data: payload,
      });

      if (error) {
        throw error;
      }

      return normalizeUser<TAuthMetadata, TAppMetadata>(data.user);
    },
  };
}
