import type { NetworkMonitor } from '../types';

export function defineNetworkMonitor<TMonitor extends NetworkMonitor>(
  monitor: TMonitor,
): TMonitor {
  return monitor;
}
