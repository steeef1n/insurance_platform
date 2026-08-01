import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('admin route is role isolated and renders real backend sections', async () => {
  const [app, page, client] = await Promise.all([
    read('src/App.tsx'),
    read('src/pages/admin/AdminPage.tsx'),
    read('src/api/client.ts'),
  ]);

  assert.match(app, /location\.pathname === '\/admin'/);
  assert.match(app, /isAuthenticated[\s\S]*404/);
  assert.match(page, /supportRequestLoginCode/);
  assert.match(page, /supportLogin/);
  for (const method of [
    'adminListUsers',
    'adminListManagers',
    'adminListPartners',
    'adminGetSettings',
    'getCurrentLegalDocuments',
    'adminPublishLegalDocument',
  ]) {
    assert.match(page + client, new RegExp(method));
  }
  assert.match(page, /Пользователи/);
  assert.match(page, /Менеджеры/);
  assert.match(page, /Партнёры/);
  assert.match(page, /Настройки/);
  assert.match(page, /Юридические документы/);
});

test('admin owner without a configured phone can continue with password-only login', async () => {
  const page = await read('src/pages/admin/AdminPage.tsx');

  assert.match(page, /requestError\.status === 409/);
  assert.match(page, /setPasswordOnlyLogin\(true\)/);
  assert.match(page, /codeSent && !passwordOnlyLogin/);
  assert.match(page, /Войти без SMS/);
});
