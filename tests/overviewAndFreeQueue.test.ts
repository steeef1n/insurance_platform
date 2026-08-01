import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

test('overview shows active managers and free queue refreshes automatically', async () => {
  const [admin, manager] = await Promise.all([
    readFile(new URL('src/pages/admin/AdminPage.tsx', root), 'utf8'),
    readFile(new URL('src/pages/manager/ManagerPage.tsx', root), 'utf8'),
  ]);
  assert.match(admin, /\['Менеджеры', activeManagers, `\$\{managers\.length - activeManagers\} неактивных`\]/);
  assert.match(admin, /Юридические документы/);
  assert.doesNotMatch(admin, /Legal revisions/);
  assert.match(manager, /setInterval\([\s\S]*loadFreeApplications/);
});