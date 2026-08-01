import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

async function read(path: string): Promise<string> {
  return readFile(new URL(path, root), 'utf8');
}

test('PWA manifest declares installable shell and required icons', async () => {
  const manifest = JSON.parse(await read('public/manifest.webmanifest')) as {
    name?: string;
    start_url?: string;
    display?: string;
    icons?: Array<{ src: string; sizes: string }>;
  };

  assert.equal(manifest.name, 'Страховой Клуб');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  for (const size of ['192x192', '512x512']) {
    const icon = manifest.icons?.find((entry) => entry.sizes === size);
    assert.ok(icon, `missing ${size} icon`);
    await access(new URL(`public${icon.src}`, root));
  }
});

test('HTML and app register the manifest and service worker', async () => {
  const [html, main, worker] = await Promise.all([
    read('index.html'),
    read('src/main.tsx'),
    read('public/service-worker.js'),
  ]);

  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(main, /serviceWorker\.register\('\/service-worker\.js'\)/);
  assert.match(worker, /addEventListener\('install'/);
  assert.match(worker, /addEventListener\('fetch'/);
});
