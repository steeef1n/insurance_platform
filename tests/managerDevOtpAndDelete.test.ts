import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (p: string) => readFile(new URL(p, root), 'utf8');

test('manager login exposes the development OTP and owner can delete a manager', async () => {
  const [manager, admin, client] = await Promise.all([
    read('src/pages/manager/ManagerPage.tsx'), read('src/pages/admin/AdminPage.tsx'), read('src/api/client.ts'),
  ]);
  assert.match(manager, /DEV-код:/);
  assert.doesNotMatch(manager, /import\.meta\.env\.DEV/);
  assert.match(admin, /Удалить менеджера/);
  assert.match(client, /adminDeleteSupportAgent/);
});
