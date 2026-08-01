import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const frontend = new URL('../', import.meta.url);
const backend = process.env.INSURANCE_BACKEND_ROOT ?? '/root/InsurancePlatformPy';

test('manager permissions expose real scoped workspace sections and API contracts', async () => {
  const [page, client, workspace, deals, certificates] = await Promise.all([
    readFile(new URL('src/pages/manager/ManagerPage.tsx', frontend), 'utf8'),
    readFile(new URL('src/api/client.ts', frontend), 'utf8'),
    readFile(`${backend}/app/api/routers/support_workspace.py`, 'utf8'),
    readFile(`${backend}/app/api/routers/support_deals.py`, 'utf8'),
    readFile(`${backend}/app/api/routers/support_certificates.py`, 'utf8'),
  ]);
  for (const label of ['Сделки', 'Сертификаты', 'Отчёты', 'Клиенты']) assert.match(page, new RegExp(label));
  for (const method of ['supportManagerProfile', 'supportManagerUsers', 'supportManagerReport']) assert.match(client, new RegExp(method));
  assert.match(workspace, /PERMISSION_USERS_VIEW/);
  assert.match(workspace, /PERMISSION_REPORTS/);
  assert.match(workspace, /_owned_user_ids/);
  assert.match(deals, /"manager_id": support\.support\.id/);
  assert.match(deals, /_owned_deal_or_404/);
  assert.match(certificates, /"manager_id": support\.support\.id/);
  assert.match(certificates, /_owned_certificate_or_404/);
});
