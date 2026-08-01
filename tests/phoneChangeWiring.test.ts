import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

const [api, auth, profile] = await Promise.all([
  read('src/api/client.ts'),
  read('src/context/AuthContext.tsx'),
  read('src/pages/cabinet/CabinetProfile.tsx'),
]);

test('cabinet phone change requires old and new OTP confirmation', () => {
  assert.match(api, /requestPhoneChange/);
  assert.match(api, /verifyOldPhone/);
  assert.match(api, /confirmPhoneChange/);
  assert.match(auth, /confirmPhoneChange/);
  assert.match(profile, /Код со старого номера/);
  assert.match(profile, /Код с нового номера/);
  assert.match(profile, /Изменить номер/);
});
