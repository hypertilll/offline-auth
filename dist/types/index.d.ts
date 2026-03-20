export type AuthStatus = 'booting' | 'authenticated' | 'unauthenticated';
export type SessionSource = 'provider' | 'snapshot' | 'none';
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = {
    [key: string]: JsonValue | undefined;
};
export interface NormalizedAuthUser<TUserMetadata extends JsonObject = JsonObject, TAppMetadata extends JsonObject = JsonObject, TRawUser = unknown> {
    id: string;
    email: string | null;
    phone: string | null;
    displayName: string | null;
    userMetadata: TUserMetadata;
    appMetadata: TAppMetadata;
    raw?: TRawUser;
}
export interface PersistedAuthSnapshot<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser> {
    provider: string;
    session: TSession | null;
    user: TUser | null;
    accessToken: string | null;
    refreshToken: string | null;
    expiresAt: number | null;
    lastSyncedAt: number;
}
export interface MagicLinkPayload<TMetadata extends JsonObject = JsonObject> {
    email: string;
    metadata?: TMetadata;
    redirectTo?: string;
    shouldCreateUser?: boolean;
}
export interface PasswordSignInPayload {
    email: string;
    password: string;
}
export interface SignUpPayload<TMetadata extends JsonObject = JsonObject> extends PasswordSignInPayload {
    metadata?: TMetadata;
    redirectTo?: string;
}
export interface AuthAdapterCapabilities {
    magicLink: boolean;
    password: boolean;
    signUp: boolean;
    deepLinks: boolean;
    updateProfile: boolean;
    refresh: boolean;
}
export interface AuthChangeEvent<TSession = unknown> {
    type: string;
    session: TSession | null;
}
export interface AuthAdapter<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser, TProfileUpdate extends JsonObject = JsonObject, TMagicLinkMetadata extends JsonObject = JsonObject, TSignUpMetadata extends JsonObject = TMagicLinkMetadata> {
    provider: string;
    capabilities?: Partial<AuthAdapterCapabilities>;
    getSession(): Promise<TSession | null>;
    getUser(session: TSession | null): TUser | null;
    getAccessToken?(session: TSession | null): string | null;
    getRefreshToken?(session: TSession | null): string | null;
    getExpiresAt?(session: TSession | null): number | null;
    onSessionChange?(callback: (event: AuthChangeEvent<TSession>) => void): () => void;
    signOut(): Promise<void>;
    refreshSession?(): Promise<TSession | null>;
    exchangeUrl?(url: string): Promise<TSession | null>;
    sendMagicLink?(payload: MagicLinkPayload<TMagicLinkMetadata>): Promise<void>;
    signInWithPassword?(payload: PasswordSignInPayload): Promise<TSession | null>;
    signUp?(payload: SignUpPayload<TSignUpMetadata>): Promise<TSession | null>;
    updateProfile?(payload: TProfileUpdate): Promise<TUser | null>;
}
export interface StorageAdapter {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
    isServer?: boolean;
}
export interface BiometricAvailability {
    available: boolean;
    enrolled: boolean;
    supportedTypes: string[];
}
export interface BiometricPromptOptions {
    promptMessage?: string;
    cancelLabel?: string;
}
export interface BiometricLockPreferences {
    enabled: boolean;
    lockOnBackground: boolean;
    backgroundGracePeriodMs: number;
    promptMessage: string;
    cancelLabel?: string;
}
export interface BiometricLock {
    getAvailability(): Promise<BiometricAvailability>;
    authenticate(options?: BiometricPromptOptions): Promise<boolean>;
}
export interface BiometricState extends BiometricAvailability {
    enabled: boolean;
    checkedAt: number | null;
}
export type NetworkStateSource = 'monitor' | 'browser' | 'unknown';
export interface NetworkMonitorSnapshot {
    isOnline: boolean | null;
    isInternetReachable?: boolean | null;
    connectionType?: string | null;
}
export type NetworkMonitorValue = boolean | NetworkMonitorSnapshot | null | undefined;
export interface NetworkMonitor {
    getCurrentState(): NetworkMonitorValue | Promise<NetworkMonitorValue>;
    subscribe?(callback: (snapshot: NetworkMonitorValue) => void): void | (() => void);
}
export interface NetworkState {
    isOnline: boolean | null;
    isInternetReachable: boolean | null;
    connectionType: string | null;
    source: NetworkStateSource;
    checkedAt: number | null;
}
export interface OfflineAuthConfig {
    keepSignedInOffline?: boolean;
    biometric?: Partial<BiometricLockPreferences>;
}
export interface OfflineAuthState<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser> {
    status: AuthStatus;
    provider: string;
    session: TSession | null;
    user: TUser | null;
    sessionSource: SessionSource;
    isAuthenticated: boolean;
    isLocked: boolean;
    isAwaitingAuthLink: boolean;
    isProcessingLink: boolean;
    isUsingOfflineSnapshot: boolean;
    lastError: string | null;
    lastSyncedAt: number | null;
    biometric: BiometricState;
    network: NetworkState;
}
export interface OfflineAuthContextValue<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser, TProfileUpdate extends JsonObject = JsonObject, TMagicLinkMetadata extends JsonObject = JsonObject, TSignUpMetadata extends JsonObject = TMagicLinkMetadata> extends OfflineAuthState<TSession, TUser> {
    refresh(): Promise<void>;
    signOut(): Promise<void>;
    sendMagicLink(input: MagicLinkPayload<TMagicLinkMetadata>): Promise<void>;
    signInWithPassword(input: PasswordSignInPayload): Promise<void>;
    signUp(input: SignUpPayload<TSignUpMetadata>): Promise<void>;
    updateProfile(input: TProfileUpdate): Promise<void>;
    handleUrl(url: string): Promise<boolean>;
    lock(): Promise<void>;
    unlock(options?: BiometricPromptOptions): Promise<boolean>;
    enableBiometricLock(options?: Partial<BiometricLockPreferences>): Promise<BiometricAvailability>;
    disableBiometricLock(): Promise<void>;
}
//# sourceMappingURL=index.d.ts.map