import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('bottom chat offers file attachment and owner workbook has operational sheets', async () => {
  const [chat, reports] = await Promise.all([
    readFile(new URL('../src/pages/cabinet/CabinetChat.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/OwnerOperations.tsx', import.meta.url), 'utf8'),
  ]);
  assert.match(chat, /Прикрепить файл/);
  assert.match(chat, /uploadChatFile/);
  for (const sheet of ['Сводка', 'Сделки', 'Бонусы', 'Менеджеры', 'Пользователи', 'Сертификаты']) assert.ok(reports.includes(`sheet('${sheet}'`));
});
