export interface OfflineAuthLinkingStateInput {
  enabled: boolean;
  isAuthenticated: boolean;
  stopWhenAuthenticated: boolean;
}

export function shouldListenForAuthLinks(
  input: OfflineAuthLinkingStateInput,
): boolean {
  if (!input.enabled) {
    return false;
  }

  if (!input.stopWhenAuthenticated) {
    return true;
  }

  return !input.isAuthenticated;
}
