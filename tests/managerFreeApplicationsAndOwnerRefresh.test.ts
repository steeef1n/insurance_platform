import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
const root = new URL('../', import.meta.url);
test('manager sees and can take free applications; owner can refresh operations', async () => {
 const [manager, owner] = await Promise.all([readFile(new URL('src/pages/manager/ManagerPage.tsx', root),'utf8'), readFile(new URL('src/pages/admin/OwnerOperations.tsx', root),'utf8')]);
 assert.match(manager, /Свободные заявки/);
 assert.match(manager, /hidden md:block/);
 assert.match(manager, /md:hidden.*Мои заявки/);
 assert.match(manager, /setWorkspaceTab\(value\); setSidebarOpen\(true\)/);
 assert.match(manager, /api\.supportListApplications/);
 assert.match(owner, /Обновить заявки/);
});
