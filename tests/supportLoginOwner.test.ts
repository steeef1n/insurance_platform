import assert from 'node:assert/strict';
import test from 'node:test';

const { api } = await import('../src/api/client.ts');

test('owner password-only support login omits an absent SMS code', async () => {
  const originalFetch = globalThis.fetch;
  let body: Record<string, unknown> | undefined;
  globalThis.fetch = async (_input, init) => {
    body = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ access_token: 'token', expires_in: 900 }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await api.supportLogin('owner', 'password', '');
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.deepEqual(body, { login: 'owner', password: 'password' });
});
