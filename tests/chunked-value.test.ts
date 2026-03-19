import assert from 'node:assert/strict';
import { test } from 'node:test';

const {
  DEFAULT_SECURE_STORE_CHUNK_SIZE,
  chunkStoredValue,
  createChunkMarker,
  parseChunkMarker,
} = require('../dist/storage/chunkedValue.js') as typeof import('../dist/storage/chunkedValue.js');

test('chunks oversized secure-store values into safe pieces', () => {
  const value = 'x'.repeat(DEFAULT_SECURE_STORE_CHUNK_SIZE * 2 + 24);
  const chunks = chunkStoredValue(value);

  assert.equal(chunks.length, 3);
  assert.equal(chunks.join(''), value);
  assert.ok(chunks.every((chunk) => chunk.length <= DEFAULT_SECURE_STORE_CHUNK_SIZE));
});

test('creates and parses chunk markers safely', () => {
  const marker = createChunkMarker(3);

  assert.equal(marker, '__chunked__:3');
  assert.equal(parseChunkMarker(marker), 3);
  assert.equal(parseChunkMarker('plain-value'), null);
});
