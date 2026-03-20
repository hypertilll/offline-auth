export function createAuthLinkFingerprint(url: string): string {
  let hash = 5381;

  for (const character of url) {
    hash = (hash * 33) ^ character.charCodeAt(0);
  }

  return `auth_${(hash >>> 0).toString(16)}`;
}
