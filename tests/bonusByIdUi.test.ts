import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

test('bonus credit form accepts a user ID directly', async () => {
  const source = await readFile(new URL('src/pages/admin/OwnerOperations.tsx', root), 'utf8');
  assert.match(source, /placeholder="ID пользователя"/);
  assert.doesNotMatch(source, /<option value="">Пользователь<\/option>/);
});
