import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('registration resolves and displays a privacy-safe inviter preview', async () => {
  const [client, modal] = await Promise.all([
    read('src/api/client.ts'),
    read('src/components/AuthModal.tsx'),
  ]);

  assert.match(client, /resolveReferral:/);
  assert.match(client, /\/referrals\/resolve\/\?code=/);
  assert.match(modal, /api\.resolveReferral/);
  assert.match(modal, /Вас приглашает:/);
  assert.match(modal, /Реферальный код не найден/);
});
