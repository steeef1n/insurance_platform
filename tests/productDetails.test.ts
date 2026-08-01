import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFile(new URL(path, root), 'utf8');

test('all six products have routed detail pages with required content and CTA', async () => {
  const [products, app, landing, cabinet, detail] = await Promise.all([
    read('src/data/products.ts'),
    read('src/App.tsx'),
    read('src/sections/ServicesSection.tsx'),
    read('src/pages/cabinet/CabinetServices.tsx'),
    read('src/pages/services/ProductDetailPage.tsx'),
  ]);

  for (const product of ['osago', 'kasko', 'property', 'personal', 'pds', 'legal']) {
    assert.match(products, new RegExp(`id: '${product}'`));
  }
  assert.match(app, /\/services\//);
  assert.match(landing, /navigate\(`\/services\//);
  assert.match(cabinet, /navigate\(`\/services\//);
  assert.match(detail, /Необходимые документы/);
  assert.match(detail, /Сроки и стоимость/);
  assert.match(detail, /Бонусы клуба/);
  assert.match(detail, /Частые вопросы/);
  assert.match(detail, /Оставить заявку/);
  assert.match(detail, /api\.createApplication/);
});
