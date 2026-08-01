import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('Chats tab discovers and opens each insurance chat created for an application', async () => {
  const cabinetChat = await read('src/pages/cabinet/CabinetChat.tsx');

  assert.match(cabinetChat, /api\.listChats\(accessToken\)/);
  assert.match(cabinetChat, /type\s*===\s*['"]insurance['"]/);
  assert.match(cabinetChat, /Чаты по заявкам/);
  assert.match(cabinetChat, /setActiveChat\(/);
});

test('burger menu has no duplicate logout action in a danger zone', async () => {
  const cabinetPage = await read('src/pages/cabinet/CabinetPage.tsx');

  assert.doesNotMatch(cabinetPage, /Опасная зона/);
});

test('landing header exposes login CTA and anchor navigation', async () => {
  const header = await read('src/sections/Header.tsx');

  assert.match(header, /max-w-\[1120px\]/);
  assert.match(header, /Войти/);
  assert.match(header, /onOpenAuth/);
});
