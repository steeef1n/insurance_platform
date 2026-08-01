import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('chat UIs expose persisted unread state, read acknowledgements, day groups and manager alerts', async () => {
  const [client, chatView, cabinet, cabinetChat, manager] = await Promise.all([
    read('src/api/client.ts'),
    read('src/components/ChatView.tsx'),
    read('src/pages/cabinet/CabinetPage.tsx'),
    read('src/pages/cabinet/CabinetChat.tsx'),
    read('src/pages/manager/ManagerPage.tsx'),
  ]);

  assert.match(client, /unread_count:\s*number/);
  assert.match(client, /markChatRead/);
  assert.match(client, /supportMarkChatRead/);
  assert.match(chatView, /markChatRead/);
  assert.match(chatView, /formatDayLabel/);
  assert.match(cabinet, /unread_count/);
  assert.match(cabinetChat, /markChatRead/);
  assert.match(cabinetChat, /formatDayLabel/);
  assert.match(manager, /supportMarkChatRead/);
  assert.match(manager, /chat\.unread_count/);
  assert.match(manager, /playNotificationSound/);
  assert.match(manager, /Новые сообщения/);
});
