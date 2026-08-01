import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('owner panel combines managers and administrators under the Managers section', async () => {
  const page = await read('src/pages/admin/AdminPage.tsx');

  assert.match(page, /label: 'Менеджеры'/);
  assert.match(page, /<OwnerOperations section="admins" token=\{token\} users=\{users\} managers=\{managers\} \/>/);
  assert.doesNotMatch(page, /label: 'Администраторы'/);
});
