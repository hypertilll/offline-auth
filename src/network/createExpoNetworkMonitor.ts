import * as Network from 'expo-network';

import type { NetworkMonitor, NetworkMonitorSnapshot } from '../types';

function toSnapshot(state: Network.NetworkState): NetworkMonitorSnapshot {
  const isOnline = state.isInternetReachable ?? state.isConnected ?? null;

  return {
    isOnline,
    isInternetReachable: state.isInternetReachable ?? null,
    connectionType: state.type ? String(state.type).toLowerCase() : null,
  };
}

export function createExpoNetworkMonitor(): NetworkMonitor {
  return {
    async getCurrentState() {
      return toSnapshot(await Network.getNetworkStateAsync());
    },

    subscribe(callback) {
      const subscription = Network.addNetworkStateListener((state) => {
        callback(toSnapshot(state));
      });

      return () => subscription.remove();
    },
  };
}
