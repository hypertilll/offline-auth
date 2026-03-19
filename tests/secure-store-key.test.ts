import assert from 'node:assert/strict';
import { test } from 'node:test';

const { joinSecureStoreKey, toSecureStoreKey } =
  require('../dist/storage/secureStoreKey.js') as typeof import('../dist/storage/secureStoreKey.js');

test('encodes secure-store keys using only supported native characters', () => {
  assert.equal(toSecureStoreKey('hyperbooks.offline-auth:snapshot'), 'hyperbooks.offline-auth_x3A_snapshot');
  assert.equal(toSecureStoreKey('  '), 'offline_auth');
});

test('joins secure-store keys without using native-invalid separators', () => {
  assert.equal(
    joinSecureStoreKey('hyperbooks.offline-auth', 'biometric'),
    'hyperbooks.offline-auth.biometric',
  );
});
