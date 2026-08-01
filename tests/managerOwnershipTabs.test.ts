import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
test('manager workspace separates own, free, and all chats', async () => {
  const source = await readFile(new URL('src/pages/manager/ManagerPage.tsx', root), 'utf8');
  assert.match(source, /Мои заявки/);
  assert.match(source, /Свободные/);
  assert.match(source, /Все заявки/);
  assert.match(source, /assigned_manager_id !== managerId/);
});