import type {
  NetworkMonitorValue,
  NetworkState,
  NetworkStateSource,
  OfflineAuthState,
  NormalizedAuthUser,
} from '../types';

export function createUnknownNetworkState(): NetworkState {
  return {
    isOnline: null,
    isInternetReachable: null,
    connectionType: null,
    source: 'unknown',
    checkedAt: null,
  };
}

export function normalizeNetworkState(
  value: NetworkMonitorValue,
  source: NetworkStateSource,
  now: number = Date.now(),
): NetworkState {
  if (typeof value === 'boolean') {
    return {
      isOnline: value,
      isInternetReachable: value,
      connectionType: null,
      source,
      checkedAt: now,
    };
  }

  if (!value) {
    return {
      ...createUnknownNetworkState(),
      source,
      checkedAt: now,
    };
  }

  return {
    isOnline: value.isOnline,
    isInternetReachable: value.isInternetReachable ?? value.isOnline,
    connectionType: value.connectionType ?? null,
    source,
    checkedAt: now,
  };
}

export function shouldRefreshOnReconnect<
  TSession,
  TUser extends NormalizedAuthUser,
>(
  previous: NetworkState,
  next: NetworkState,
  authState: Pick<
    OfflineAuthState<TSession, TUser>,
    'isAuthenticated' | 'sessionSource'
  >,
): boolean {
  return (
    previous.isOnline !== true &&
    next.isOnline === true &&
    authState.isAuthenticated &&
    authState.sessionSource === 'snapshot'
  );
}
