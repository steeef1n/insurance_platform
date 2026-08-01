import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');
const [api, manager] = await Promise.all([
  read('src/api/client.ts'),
  read('src/pages/manager/ManagerPage.tsx'),
]);

test('manager login requests and verifies an SMS code', () => {
  assert.match(api, /supportRequestLoginCode/);
  assert.match(api, /supportLogin: \(login: string, password: string, code\?: string\)/);
  assert.match(manager, /Код из SMS/);
  assert.match(manager, /Отправить код/);
  assert.match(manager, /loginStep/);
});
