import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('footer shows current brand, contact and legal details', async () => {
  const footer = await readFile(new URL('../src/sections/Footer.tsx', import.meta.url), 'utf8');
  assert.match(footer, /Страховой Клуб/);
  assert.doesNotMatch(footer, /Первый Страховой Клуб/);
  assert.match(footer, /89203080404/);
  assert.match(footer, /© 2026 1СК Страховой Клуб/);
  assert.match(footer, /ИП КОЩЕЕВА ЕКАТЕРИНА ВЛАДИМИРОВНА/);
});
