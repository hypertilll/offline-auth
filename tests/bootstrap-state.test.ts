import assert from 'node:assert/strict';
import { test } from 'node:test';

const { canApplyBootstrapResult } =
  require('../dist/react/bootstrapState.js') as typeof import('../dist/react/bootstrapState.js');

test('only applies bootstrap results while auth state is still booting', () => {
  assert.equal(canApplyBootstrapResult('booting'), true);
  assert.equal(canApplyBootstrapResult('authenticated'), false);
  assert.equal(canApplyBootstrapResult('unauthenticated'), false);
});
