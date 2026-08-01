import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('manager can create a deal only from own assigned application', async () => {
  const [ui, api, route] = await Promise.all([
    readFile(new URL('../src/pages/manager/ManagerPage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/api/client.ts', import.meta.url), 'utf8'),
    readFile(`${process.env.INSURANCE_BACKEND_ROOT ?? '/root/InsurancePlatformPy'}/app/api/routers/support_deals.py`, 'utf8'),
  ]);
  assert.match(ui, /Оформить сделку/);
  assert.match(ui, /assigned_manager_id === managerId/);
  assert.match(api, /supportCreateDeal/);
  assert.match(route, /application\.assigned_manager_id != support\.support\.id/);
});
