import assert from 'node:assert/strict';
import { test } from 'node:test';

const { shouldListenForAuthLinks } =
  require('../dist/linking/linkingState.js') as typeof import('../dist/linking/linkingState.js');

test('stops auth-link listening once authenticated when configured to do so', () => {
  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: false,
      isAwaitingAuthLink: true,
      stopWhenAuthenticated: true,
    }),
    true,
  );

  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: true,
      isAwaitingAuthLink: true,
      stopWhenAuthenticated: true,
    }),
    false,
  );

  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: true,
      isAwaitingAuthLink: true,
      stopWhenAuthenticated: false,
    }),
    true,
  );

  assert.equal(
    shouldListenForAuthLinks({
      enabled: true,
      isAuthenticated: false,
      isAwaitingAuthLink: false,
      stopWhenAuthenticated: true,
    }),
    false,
  );
});
