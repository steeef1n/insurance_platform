import assert from 'node:assert/strict';
import test from 'node:test';

import { createClientMessageId } from '../src/utils/clientMessageId.ts';

const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

test('uses crypto.randomUUID when it is available', () => {
  const expected = '11111111-2222-4333-8444-555555555555';
  let calls = 0;

  const actual = createClientMessageId({
    randomUUID: () => {
      calls += 1;
      return expected;
    },
  });

  assert.equal(actual, expected);
  assert.equal(calls, 1);
});

test('creates a UUID v4 with getRandomValues when randomUUID is unavailable', () => {
  const actual = createClientMessageId({
    getRandomValues: (values) => {
      values.fill(0xab);
      return values;
    },
  });

  assert.match(actual, UUID_V4_PATTERN);
  assert.equal(actual, 'abababab-abab-4bab-abab-abababababab');
});

test('legacy fallback remains UUID-shaped and collision resistant', () => {
  const ids = Array.from({ length: 1_000 }, () => createClientMessageId(null));

  assert.equal(new Set(ids).size, ids.length);
  ids.forEach((id) => assert.match(id, UUID_V4_PATTERN));
});
