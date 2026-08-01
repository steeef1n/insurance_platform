import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../src/pages/manager/ManagerPage.tsx', import.meta.url), 'utf8');

test('manager workspace uses a mobile drawer and 44px primary controls', () => {
  assert.match(source, /sidebarOpen/);
  assert.match(source, /md:translate-x-0/);
  assert.match(source, /md:hidden/);
  assert.match(source, /w-11 h-11/);
  assert.match(source, /setSidebarOpen\(false\)/);
});
