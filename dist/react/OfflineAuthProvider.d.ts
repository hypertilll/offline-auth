import { PropsWithChildren } from 'react';
import type { AuthAdapter, BiometricLock, JsonObject, NetworkMonitor, NormalizedAuthUser, OfflineAuthConfig, OfflineAuthContextValue, StorageAdapter } from '../types';
export interface OfflineAuthProviderProps<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser, TProfileUpdate extends JsonObject = JsonObject, TMagicLinkMetadata extends JsonObject = JsonObject, TSignUpMetadata extends JsonObject = TMagicLinkMetadata> {
    adapter: AuthAdapter<TSession, TUser, TProfileUpdate, TMagicLinkMetadata, TSignUpMetadata>;
    storage: StorageAdapter;
    storageKey: string;
    biometricLock?: BiometricLock;
    networkMonitor?: NetworkMonitor;
    config?: OfflineAuthConfig;
}
export declare function OfflineAuthProvider<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser, TProfileUpdate extends JsonObject = JsonObject, TMagicLinkMetadata extends JsonObject = JsonObject, TSignUpMetadata extends JsonObject = TMagicLinkMetadata>({ adapter, storage, storageKey, biometricLock, networkMonitor, config, children, }: PropsWithChildren<OfflineAuthProviderProps<TSession, TUser, TProfileUpdate, TMagicLinkMetadata, TSignUpMetadata>>): import("react/jsx-runtime").JSX.Element;
export declare function useOfflineAuth<TSession = unknown, TUser extends NormalizedAuthUser = NormalizedAuthUser, TProfileUpdate extends JsonObject = JsonObject, TMagicLinkMetadata extends JsonObject = JsonObject, TSignUpMetadata extends JsonObject = TMagicLinkMetadata>(): OfflineAuthContextValue<TSession, TUser, TProfileUpdate, TMagicLinkMetadata, TSignUpMetadata>;
//# sourceMappingURL=OfflineAuthProvider.d.ts.map