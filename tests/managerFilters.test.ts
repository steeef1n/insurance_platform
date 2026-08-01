import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../src/pages/manager/ManagerPage.tsx', import.meta.url), 'utf8');

test('manager chat list provides search and required local filters', () => {
  assert.match(source, /chatQuery/);
  assert.match(source, /typeFilter/);
  assert.match(source, /statusFilter/);
  assert.match(source, /assignmentFilter/);
  assert.match(source, /filteredChats\.map/);
  assert.match(source, /Поиск по клиенту или заявке/);
});
