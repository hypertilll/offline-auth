export interface OfflineAuthLinkingStateInput {
  enabled: boolean;
  isAuthenticated: boolean;
  isAwaitingAuthLink: boolean;
  stopWhenAuthenticated: boolean;
}

export function shouldListenForAuthLinks(
  input: OfflineAuthLinkingStateInput,
): boolean {
  if (!input.enabled) {
    return false;
  }

  if (!input.stopWhenAuthenticated) {
    return input.isAwaitingAuthLink;
  }

  return !input.isAuthenticated && input.isAwaitingAuthLink;
}
