import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
test('owner assignment picker includes all active managers and defaults to the current assignee', async () => {
  const source = await readFile(new URL('src/pages/admin/OwnerOperations.tsx', root), 'utf8');
  assert.match(source, /assignment\[a\.id\] \?\? String\(a\.assigned_manager_id \?\? ''\)/);
  assert.doesNotMatch(source, /activeManagers\.filter\(m => m\.id !== a\.assigned_manager_id\)/);
});
