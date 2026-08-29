import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

const BACKEND_ROOT = process.env.INSURANCE_BACKEND_ROOT ?? '/root/InsurancePlatformPy';

const read = (rel: string) => readFile(path.join(BACKEND_ROOT, rel), 'utf8');

test('admin support-agent create accepts and persists permissions, phone and role', async () => {
  const dto = await read('app/models/dto/support_agent.py');
  const dtoCreate = dto.split('class SupportAgentCreate')[1]?.split('class ')[0] ?? '';
  assert.match(dtoCreate, /permissions:\s*list\[str\]/);
  assert.match(dtoCreate, /phone:\s*str \| None/);
  assert.match(dtoCreate, /role:\s*str\s*=/);
  assert.match(dtoCreate, /_validate_permissions/);

  const router = await read('app/api/routers/admin.py');
  const createFn = router.split('async def create_support_agent')[1]?.split('async def ')[0] ?? '';
  assert.match(createFn, /permissions=payload\.permissions/);
  assert.match(createFn, /phone=payload\.phone/);
  assert.match(createFn, /role=payload\.role/);

  const repo = await read('app/repositories/support_agent_repository.py');
  const repoCreate = repo.split('async def create')[1]?.split('async def ')[0] ?? '';
  assert.match(repoCreate, /permissions=list\(permissions or \[\]\)/);
  assert.match(repoCreate, /phone=phone/);
  assert.match(repoCreate, /role=role/);
});

test('manager deal and certificate actions surface API errors in the workspace UI', async () => {
  const page = await readFile(
    path.join(import.meta.dirname, '../src/pages/manager/ManagerPage.tsx'),
    'utf8',
  );
  assert.match(page, /workspaceError/);
  for (const call of ['supportCompleteDeal', 'supportChangeDealStatus', 'supportChangeCertificateStatus']) {
    const callIdx = page.indexOf(`api.${call}(`);
    assert.ok(callIdx >= 0, `${call} is used`);
    const slice = page.slice(callIdx, callIdx + 900);
    assert.match(slice, /\.catch\(/, `${call} must have .catch with visible error`);
    assert.match(slice, /setWorkspaceError\(/, `${call} must report errors via setWorkspaceError`);
  }
  assert.match(page, /role="alert"/);
});
