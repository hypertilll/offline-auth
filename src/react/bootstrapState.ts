import type { AuthStatus } from '../types';

export function canApplyBootstrapResult(status: AuthStatus): boolean {
  return status === 'booting';
}
