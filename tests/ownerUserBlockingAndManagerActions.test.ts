import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
test('owner can block and unblock users, while permanent manager delete stays below permission edit', async () => {
  const [page, api] = await Promise.all([
    readFile(new URL('src/pages/admin/AdminPage.tsx', root), 'utf8'),
    readFile(new URL('src/api/client.ts', root), 'utf8'),
  ]);
  assert.match(api, /adminBlockUser/);
  assert.match(api, /adminUnblockUser/);
  assert.match(page, /Заблокировать/);
  assert.match(page, /Разблокировать/);
  assert.match(page, /flex flex-col items-start gap-2/);
});
