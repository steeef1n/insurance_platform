import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('customer chat exposes a visible attachment action and owner can export report table', async () => {
  const [chat, owner] = await Promise.all([
    readFile(new URL('../src/components/ChatView.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/admin/OwnerOperations.tsx', import.meta.url), 'utf8'),
  ]);
  assert.match(chat, /Прикрепить файл/);
  assert.match(chat, />Файл</);
  assert.match(owner, /Excel \(\.xls\)/);
  assert.match(owner, /downloadReportCsv/);
});

test('customer API does not expose internal deal status events, manager has explicit completion', async () => {
  const backend = process.env.INSURANCE_BACKEND_ROOT ?? '/root/InsurancePlatformPy';
  const [deals, supportDeals, chats] = await Promise.all([
    readFile(`${backend}/app/api/routers/deals.py`, 'utf8'),
    readFile(`${backend}/app/api/routers/support_deals.py`, 'utf8'),
    readFile(`${backend}/app/api/routers/chats.py`, 'utf8'),
  ]);
  assert.doesNotMatch(deals, /status_events=/);
  assert.match(supportDeals, /@router\.post\("\/{deal_id}\/complete\/"/);
  assert.match(chats, /sender_subject_type != "system"/);
});
