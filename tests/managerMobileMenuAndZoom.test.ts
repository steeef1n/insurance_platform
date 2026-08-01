import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
test('manager mobile menu starts closed and login controls do not trigger iOS zoom', async () => {
  const source = await readFile(new URL('src/pages/manager/ManagerPage.tsx', root), 'utf8');
  assert.match(source, /useState\(false\);\n {2}const \[chatQuery, setChatQuery\]/);
  assert.match(source, /text-base sm:text-sm focus:outline-none/);
  assert.match(source, /document\.activeElement instanceof HTMLElement\) document\.activeElement\.blur\(\)/);
  assert.match(source, /onClick=\{\(\) => setSidebarOpen\(\(open\) => !open\)\}/);
  assert.match(source, /fixed inset-y-0 left-0 z-40/);
  assert.match(source, /fixed inset-0 z-30 bg-gray-950\/30/);
});
