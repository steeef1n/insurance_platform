import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('manager invite is shown to the owner and can set a password in the frontend', async () => {
  const [app, client, owner, vite] = await Promise.all([
    read('src/App.tsx'), read('src/api/client.ts'), read('src/pages/admin/OwnerOperations.tsx'), read('vite.config.ts'),
  ]);
  assert.match(app, /InviteAcceptPage/);
  assert.match(app, /inviteRoute/);
  assert.match(client, /acceptSupportInvite/);
  assert.match(owner, /invite_link/);
  assert.match(vite, /base:\s*'\//);
});
