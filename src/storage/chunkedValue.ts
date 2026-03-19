const CHUNK_MARKER_PREFIX = '__chunked__:';
export const DEFAULT_SECURE_STORE_CHUNK_SIZE = 1500;

export function chunkStoredValue(
  value: string,
  chunkSize = DEFAULT_SECURE_STORE_CHUNK_SIZE,
): string[] {
  if (chunkSize <= 0) {
    return [value];
  }

  if (value.length <= chunkSize) {
    return [value];
  }

  const chunks: string[] = [];
  for (let index = 0; index < value.length; index += chunkSize) {
    chunks.push(value.slice(index, index + chunkSize));
  }

  return chunks;
}

export function createChunkMarker(chunkCount: number): string {
  return `${CHUNK_MARKER_PREFIX}${chunkCount}`;
}

export function parseChunkMarker(value: string | null): number | null {
  if (!value?.startsWith(CHUNK_MARKER_PREFIX)) {
    return null;
  }

  const chunkCount = Number(value.slice(CHUNK_MARKER_PREFIX.length));
  return Number.isInteger(chunkCount) && chunkCount > 0 ? chunkCount : null;
}
