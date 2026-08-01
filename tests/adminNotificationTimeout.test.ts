import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

test('owner-panel success notifications disappear automatically', async () => {
  const source = await readFile(new URL('src/pages/admin/AdminPage.tsx', root), 'utf8');
  assert.match(source, /setTimeout\(\(\) => setSuccess\(null\), 4000\)/);
});
