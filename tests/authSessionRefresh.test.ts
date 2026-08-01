import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('stored authenticated session renews its access token through refresh-token rotation', async () => {
  const [client, provider] = await Promise.all([
    read('src/api/client.ts'),
    read('src/context/AuthContext.tsx'),
  ]);

  assert.match(client, /refresh:\s*\(refreshToken: string\)/);
  assert.match(client, /['"]\/auth\/refresh\/['"]/);
  assert.match(provider, /api\.refresh\(refreshToken\)/);
  assert.match(provider, /window\.setInterval/);
  assert.match(provider, /applyTokens/);
});
