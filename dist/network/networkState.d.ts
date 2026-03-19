import type { NetworkMonitorValue, NetworkState, NetworkStateSource, OfflineAuthState, NormalizedAuthUser } from '../types';
export declare function createUnknownNetworkState(): NetworkState;
export declare function normalizeNetworkState(value: NetworkMonitorValue, source: NetworkStateSource, now?: number): NetworkState;
export declare function shouldRefreshOnReconnect<TSession, TUser extends NormalizedAuthUser>(previous: NetworkState, next: NetworkState, authState: Pick<OfflineAuthState<TSession, TUser>, 'isAuthenticated' | 'sessionSource'>): boolean;
//# sourceMappingURL=networkState.d.ts.map