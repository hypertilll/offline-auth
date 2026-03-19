const SAFE_SECURE_STORE_KEY_PATTERN = /^[A-Za-z0-9._-]$/;
const DEFAULT_SECURE_STORE_KEY = 'offline_auth';

export function toSecureStoreKey(key: string): string {
  const normalizedKey = key.trim();
  if (!normalizedKey) {
    return DEFAULT_SECURE_STORE_KEY;
  }

  return Array.from(normalizedKey)
    .map((character) => {
      if (SAFE_SECURE_STORE_KEY_PATTERN.test(character)) {
        return character;
      }

      const codePoint = character.codePointAt(0);
      return codePoint === undefined
        ? DEFAULT_SECURE_STORE_KEY
        : `_x${codePoint.toString(16).toUpperCase()}_`;
    })
    .join('');
}

export function joinSecureStoreKey(base: string, suffix: string): string {
  return `${toSecureStoreKey(base)}.${toSecureStoreKey(suffix)}`;
}
