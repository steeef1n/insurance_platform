import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
test('manager creation uses permission checkboxes without a duplicate administrator table', async () => {
  const source = await readFile(new URL('src/pages/admin/OwnerOperations.tsx', root), 'utf8');
  assert.match(source, /type="checkbox"/);
  assert.doesNotMatch(source, /<select multiple value=\{adminForm\.permissions\}/);
  assert.doesNotMatch(source, /headers=\{\['Логин', 'Имя', 'Телефон', 'Статус'\]\}/);
  assert.match(source, /h-11 rounded-xl border px-3/);
  assert.match(source, /flex h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm/);
  assert.match(source, /h-11 rounded-xl bg-slate-950/);
  assert.ok(source.indexOf('h-11 rounded-xl bg-slate-950') < source.indexOf('<fieldset className="sm:col-span-4">'));
  assert.doesNotMatch(source, /Права менеджера/);
  assert.match(source, /w-full h-11 rounded-xl bg-slate-950/);
});