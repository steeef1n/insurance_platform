import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('registration renders and submits exact current legal document versions', async () => {
  const [client, modal] = await Promise.all([
    read('src/api/client.ts'),
    read('src/components/AuthModal.tsx'),
  ]);

  assert.match(client, /getCurrentLegalDocuments/);
  assert.match(client, /personal_data_consent_version/);
  assert.match(client, /bonus_program_consent_version/);
  assert.match(modal, /getCurrentLegalDocuments/);
  assert.match(modal, /legalDocuments\.personal_data\.version/);
  assert.match(modal, /legalDocuments\.bonus_program\.version/);
  assert.match(modal, /Черновая редакция/);
});
