import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('cabinet exposes partner-backed certificate request and history flow', async () => {
  const [client, page, services, certificates] = await Promise.all([
    read('src/api/client.ts'),
    read('src/pages/cabinet/CabinetPage.tsx'),
    read('src/pages/cabinet/CabinetServices.tsx'),
    read('src/pages/cabinet/CabinetCertificates.tsx'),
  ]);

  assert.match(client, /listPartners:/);
  assert.match(client, /listCertificates:/);
  assert.match(client, /createCertificate:/);
  assert.match(client, /downloadCertificate:/);
  assert.match(page, /id: 'certificates'/);
  assert.match(services, /onNavigateToCertificates/);
  assert.match(certificates, /api\.createCertificate/);
  assert.match(certificates, /Мои заявки/);
  assert.match(certificates, /Открыть бонусный чат/);
});
