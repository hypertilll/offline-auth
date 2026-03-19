import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { NetworkState } from '../dist/types/index.js';

const { createUnknownNetworkState, normalizeNetworkState, shouldRefreshOnReconnect } =
  require('../dist/network/networkState.js') as typeof import('../dist/network/networkState.js');

test('normalizes boolean monitor values into network state', () => {
  const network = normalizeNetworkState(true, 'monitor', 1234);

  assert.deepEqual(network, {
    isOnline: true,
    isInternetReachable: true,
    connectionType: null,
    source: 'monitor',
    checkedAt: 1234,
  });
});

test('normalizes structured network values and preserves connection type', () => {
  const network = normalizeNetworkState(
    {
      isOnline: false,
      isInternetReachable: false,
      connectionType: 'wifi',
    },
    'monitor',
    5678,
  );

  assert.deepEqual(network, {
    isOnline: false,
    isInternetReachable: false,
    connectionType: 'wifi',
    source: 'monitor',
    checkedAt: 5678,
  });
});

test('unknown network values fall back to the unknown state shape', () => {
  const unknown = createUnknownNetworkState();
  const network = normalizeNetworkState(null, 'unknown', 9999);

  assert.deepEqual(network, {
    ...unknown,
    source: 'unknown',
    checkedAt: 9999,
  });
});

test('reconnect refresh only triggers for authenticated snapshot sessions', () => {
  const previous: NetworkState = {
    isOnline: false,
    isInternetReachable: false,
    connectionType: null,
    source: 'monitor',
    checkedAt: 1000,
  };
  const next: NetworkState = {
    isOnline: true,
    isInternetReachable: true,
    connectionType: 'wifi',
    source: 'monitor',
    checkedAt: 2000,
  };

  assert.equal(
    shouldRefreshOnReconnect(previous, next, {
      isAuthenticated: true,
      sessionSource: 'snapshot',
    }),
    true,
  );
  assert.equal(
    shouldRefreshOnReconnect(previous, next, {
      isAuthenticated: true,
      sessionSource: 'provider',
    }),
    false,
  );
  assert.equal(
    shouldRefreshOnReconnect(previous, next, {
      isAuthenticated: false,
      sessionSource: 'snapshot',
    }),
    false,
  );
});
