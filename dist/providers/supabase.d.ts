import type { Session, User } from '@supabase/supabase-js';
import type { AuthAdapter, JsonObject, NormalizedAuthUser } from '../types';
type SupabaseOtpType = 'signup' | 'magiclink' | 'recovery' | 'invite' | 'email_change' | 'email';
type SupabaseLikeClient<TAuthMetadata extends JsonObject, TProfileUpdate extends JsonObject> = {
    auth: {
        getSession(): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        onAuthStateChange(callback: (event: string, session: Session | null) => void): {
            data: {
                subscription: {
                    unsubscribe(): void;
                };
            };
        };
        signOut(): Promise<{
            error: Error | null;
        }>;
        refreshSession(): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        setSession(tokens: {
            access_token: string;
            refresh_token: string;
        }): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        exchangeCodeForSession?(authCode: string): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        signInWithOtp(args: {
            email: string;
            options?: {
                data?: TAuthMetadata;
                emailRedirectTo?: string;
                shouldCreateUser?: boolean;
            };
        }): Promise<{
            error: Error | null;
        }>;
        signInWithPassword(args: {
            email: string;
            password: string;
        }): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        signUp(args: {
            email: string;
            password: string;
            options?: {
                data?: TAuthMetadata;
                emailRedirectTo?: string;
            };
        }): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
        updateUser(args: {
            data: TProfileUpdate;
        }): Promise<{
            data: {
                user: User | null;
            };
            error: Error | null;
        }>;
        verifyOtp(args: {
            token_hash: string;
            type: SupabaseOtpType;
        }): Promise<{
            data: {
                session: Session | null;
            };
            error: Error | null;
        }>;
    };
};
export type SupabaseAuthUser<TUserMetadata extends JsonObject = JsonObject, TAppMetadata extends JsonObject = JsonObject> = NormalizedAuthUser<TUserMetadata, TAppMetadata, User>;
export declare function createSupabaseAuthAdapter(config: {
    supabase: SupabaseLikeClient<JsonObject, JsonObject>;
    getMagicLinkRedirectTo?: () => string;
}): AuthAdapter<Session, SupabaseAuthUser>;
export declare function createSupabaseAuthAdapter<TAuthMetadata extends JsonObject = JsonObject, TAppMetadata extends JsonObject = JsonObject, TProfileUpdate extends JsonObject = Partial<TAuthMetadata> & JsonObject>(config: {
    supabase: SupabaseLikeClient<TAuthMetadata, TProfileUpdate>;
    getMagicLinkRedirectTo?: () => string;
}): AuthAdapter<Session, SupabaseAuthUser<TAuthMetadata, TAppMetadata>, TProfileUpdate, TAuthMetadata, TAuthMetadata>;
export {};
//# sourceMappingURL=supabase.d.ts.map