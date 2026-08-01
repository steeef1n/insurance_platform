import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('cabinet exposes an authenticated editable profile', async () => {
  const [client, auth, provider, cabinet, profile] = await Promise.all([
    read('src/api/client.ts'),
    read('src/context/auth.ts'),
    read('src/context/AuthContext.tsx'),
    read('src/pages/cabinet/CabinetPage.tsx'),
    read('src/pages/cabinet/CabinetProfile.tsx'),
  ]);

  assert.match(client, /updateMe:/);
  assert.match(auth, /updateProfile:/);
  assert.match(provider, /setUser\(updated\)/);
  assert.match(cabinet, /id: 'profile'/);
  assert.match(cabinet, /<CabinetProfile/);
  assert.match(profile, /Телефон/);
  assert.match(profile, /disabled/);
  assert.match(profile, /await updateProfile/);
});
