import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('landing has no duplicate login CTA or bonus-network section', async () => {
  const [app, header, hero] = await Promise.all([
    readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/sections/Header.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/sections/HeroSection.tsx', import.meta.url), 'utf8'),
  ]);
  assert.doesNotMatch(app, /<BonusSystemSection/);
  assert.match(app, /Войти в личный кабинет/);
  assert.doesNotMatch(hero, />Войти</);
  assert.doesNotMatch(header, />Войти</);
});
