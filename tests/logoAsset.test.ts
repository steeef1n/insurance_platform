import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

test('shared logo uses the supplied brand icon asset', async () => {
  const logo = await readFile(new URL('../src/components/Logo.tsx', import.meta.url), 'utf8');
  await access(new URL('../src/assets/logo_1sk_icon.png', import.meta.url));
  assert.match(logo, /logo_1sk_icon\.png/);
  assert.match(logo, /alt="1СК"/);
});
