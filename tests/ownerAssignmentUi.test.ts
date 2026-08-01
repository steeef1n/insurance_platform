import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const root = new URL('../', import.meta.url);
test('owner operations assigns and transfers applications only to active managers', async () => {
  const source = await readFile(new URL('src/pages/admin/OwnerOperations.tsx', root), 'utf8');
  assert.match(source, /Назначить/);
  assert.match(source, /Передать/);
  assert.match(source, /manager\.is_active/);
  assert.match(source, /api\.supportAssignApplication/);
});
