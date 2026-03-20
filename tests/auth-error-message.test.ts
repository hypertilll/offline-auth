import assert from 'node:assert/strict';
import { test } from 'node:test';

const { toAuthLinkErrorMessage } =
  require('../dist/react/authErrorMessage.js') as typeof import('../dist/react/authErrorMessage.js');

test('maps expired auth-link errors into a user-facing message', () => {
  assert.equal(
    toAuthLinkErrorMessage(new Error('Email link is invalid or has expired')),
    'This sign-in link has expired. Request a new one and try again.',
  );
});

test('maps invalid auth-link errors into a user-facing message', () => {
  assert.equal(
    toAuthLinkErrorMessage(new Error('OTP is invalid or has already been used')),
    'This sign-in link is no longer valid. Request a new one and try again.',
  );
});
