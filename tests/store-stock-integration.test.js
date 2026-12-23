import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { splitStockDetails, storeStockRedirects } from '../src/data/stock-detail-build.mjs';
import { getStockStorePath, shops } from '../src/data/shops.ts';
import { storeCollections } from '../src/data/store-assortments.ts';
import { createIdentifier } from '../src/data/store-product-lines.ts';

test('permanent stores point to inline inventory, temporary clinic boards retain their pages', () => {
  for (const shop of shops.filter(s => s.visit)) {
    assert.equal(getStockStorePath(shop.id), '/shops/' + shop.id + '/#stock');
    assert.ok(shop.handles?.length, shop.id);
  }
  assert.equal(getStockStorePath('chiikawa-clinic-nagoya-2026'), '/stock/stores/chiikawa-clinic-nagoya-2026/');
});

test('clinic and bakery listings respect branch and variant boundaries', () => {
  const second = storeCollections.find(c => c.series === 'ちいかわクリニック 第2弾');
  assert.equal(second.stores.length, 12);
  assert.ok(!second.stores.includes('chiikawa-land-tokyo-station'));
  assert.equal(second.release, '2026-12-11');
  const sets = storeCollections.filter(c => c.series === 'サマーギフト' && c.family === 'bakery');
  assert.ok(sets.length && !sets.some(c => c.stores.includes('chiikawa-bakery-mini')));
  const identify = createIdentifier([], []);
  const name = 'ちいかわクリニック みんなでみがこう 歯なみんなのマルチスタンド';
  const line = identify('chiikawa-land-yokohama', name + '（ハチワレ）');
  assert.equal(line.variant, 'ハチワレ');
  assert.equal(line.key, identify('chiikawa-land-kyoto', name).key);
  assert.ok(line.previousShared && line.previousShared !== line.key);
});

test('the product search loads only the requested batch of pre-rendered histories', () => {
  const root = mkdtempSync(join(tmpdir(), 'shop-details-'));
  const file = join(root, 'stock/items/index.html');
  try {
    mkdirSync(join(root, 'stock/items'), { recursive: true });
    mkdirSync(join(root, '_astro'));
    const html = '<section data-shop="store">&lt;safe&gt;' + 'あ'.repeat(9500) + '</section>';
    const template = id => '<template data-stock-detail="' + id + '">' + html + '</template>';
    const split = () => splitStockDetails(pathToFileURL(root + '/'));
    writeFileSync(file, template('i-1') + template('i-2'));
    split();
    const index = readFileSync(file, 'utf8');
    const chunks = [...index.matchAll(/data-history="([^"]+)"/g)];
    assert.equal(chunks.length, 2);
    assert.notEqual(chunks[0][1], chunks[1][1]);
    assert.ok(!index.includes('data-shop'));
    assert.deepEqual(JSON.parse(readFileSync(join(root, chunks[0][1]), 'utf8')), { 'i-1': html });
    writeFileSync(file, template('i-1') + template('i-1'));
    assert.throws(split, /Invalid stock item/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('Cloudflare receives only one matching product rule per venue, with static routes first', () => {
  const rules = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8').trim().split(/\r?\n/);
  const result = storeStockRedirects(rules, ['kyoto'], ['clinic']);
  assert.ok(!result.some(line => line.includes(':store/products/')));
  for (const slash of ['/', '']) {
    assert.ok(result.includes('/stock/stores/kyoto/products/:product' + slash + ' /shops/kyoto/#:product 301'));
    assert.ok(result.includes('/stock/stores/clinic/products/:product' + slash + ' /stock/stores/clinic/#:product 301'));
  }
  const firstDynamic = result.findIndex(line => line.includes(':'));
  assert.ok(result.slice(firstDynamic).every(line => line.includes(':')));
  const large = storeStockRedirects(rules, Array.from({ length: 55 }, (_, i) => 's' + i), ['clinic']);
  assert.ok(large.some(line => line.includes(':store/products/')));
  assert.ok(large.filter(line => line.includes(':')).length <= 100);
  assert.throws(() => storeStockRedirects(rules, ['kyoto'], ['kyoto']), /Duplicate store/);
});
