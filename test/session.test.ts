import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ADMIN_SESSION_TTL_MS, isAdminSessionExpired } from '../src/session';

test('mobile admin session expires after seven days', () => {
  const now = 2_000_000_000;
  assert.equal(ADMIN_SESSION_TTL_MS, 7 * 24 * 60 * 60 * 1000);
  assert.equal(isAdminSessionExpired(String(now), now + ADMIN_SESSION_TTL_MS - 1), false);
  assert.equal(isAdminSessionExpired(String(now), now + ADMIN_SESSION_TTL_MS), true);
});

test('missing, malformed, or future mobile session timestamps expire', () => {
  const now = 2_000_000_000;
  assert.equal(isAdminSessionExpired(null, now), true);
  assert.equal(isAdminSessionExpired('not-a-timestamp', now), true);
  assert.equal(isAdminSessionExpired(String(now + 61_000), now), true);
});
