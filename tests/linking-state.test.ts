import assert from 'node:assert/strict';
import { test } from 'node:test';

const { shouldListenForAuthLinks } =
  require('../dist/linking/linkingState.js') as typeof import('../dist/linking/linkingState.js');

test('stops auth-link listening once authenticated when configured to do so', () => {
  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: false,
      stopWhenAuthenticated: true,
    }),
    true,
  );

  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: true,
      stopWhenAuthenticated: true,
    }),
    false,
  );

  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: true,
      stopWhenAuthenticated: false,
    }),
    true,
  );
});
