import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { news } from '../src/data/news.ts';
import { getShopPath, shops } from '../src/data/shops.ts';
import { releaseSeries, releaseProducts } from '../src/data/release-catalog.ts';
import { editorialTargets } from '../src/data/editorial-targets.ts';
import { editorialUpdates, validateUpdates } from '../src/data/editorial-updates.ts';

test('the update registry covers existing content without creating new article URLs', () => {
  const paths = new Set(editorialTargets.map(target => target.path));
  assert.equal(paths.size, editorialTargets.length);
  assert.equal(editorialTargets.filter(x => x.kind === 'news').length, news.length);
  for (const item of news) assert.ok(paths.has('/news/' + item.slug + '/'));
  assert.equal(paths.has('/guides/releases/'), false);
  for (const series of Object.keys(releaseSeries)) {
    assert.ok(paths.has('/guides/releases/?series=' + series));
    assert.ok(releaseProducts.some(item => item.series === series));
  }
  assert.ok([...paths].every(path => !path.startsWith('/stock/') && !path.startsWith('/tickets/')));
});

test('each store guide has a distinct identity, address, access and official source', () => {
  for (const shop of shops) {
    if (!shop.visit) continue;
    assert.equal(getShopPath(shop.id), '/shops/' + shop.id + '/');
    assert.ok(shop.openingHours && shop.officialUrl && shop.visit.address && shop.visit.access && shop.visit.tip);
    const target = editorialTargets.find(entry => entry.path === getShopPath(shop.id));
    assert.ok(target);
    for (const url of [shop.officialUrl, shop.visit.accessUrl, shop.visit.tipUrl, shop.visit.admissionUrl]) {
      if (url) assert.ok(target.sources.includes(url), shop.id + ' should match the shop source ' + url);
    }
    assert.ok(!shop.temporary);
  }
  assert.equal(getShopPath('chiikawa-park-ikebukuro'), '/chiikawa-park/');
  assert.equal(getShopPath('not-in-directory'), undefined);
});

test('one verified update per topic and existing target, with safe sources and dates', () => {
  const paths = new Set(editorialTargets.map(target => target.path));
  validateUpdates(editorialUpdates, paths);
  const entry = { target: '/clinic/', topic: 'sales', title: 'テスト', paragraphs: ['案内'], date: '2026-12-20', source: 'https://example.com/', sourceLabel: '出典' };
  validateUpdates([entry], paths);
  assert.throws(() => validateUpdates([entry, entry], paths));
  for (const invalid of [
    { target: '/news/unknown/' }, { source: 'javascript:alert(1)' }, { title: '<h1>' }, { topic: 'post' },
    { date: '2026-02-30' }, { publishedOn: '2026-12-21' }, { validThrough: '2026-12-19' }, { paragraphs: [] },
  ]) assert.throws(() => validateUpdates([{ ...entry, ...invalid }], paths));
});

test('product bookmarks resolve to inline details instead of generating product routes', () => {
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8').split(/\r?\n/);
  for (const [from, to, file] of [
    ['/stock/items/:item', '/stock/items/#:item', 'stock/items/[itemId]'],
    ['/stock/stores/:store/products/:product', '/stock/stores/:store/#:product', 'stock/stores/[storeId]/products/[productId]'],
    ['/guides/releases/:product', '/guides/releases/#:product', 'guides/releases/[product]'],
  ]) {
    for (const slash of ['', '/']) assert.ok(redirects.includes(from + slash + ' ' + to + ' 301'));
    assert.equal(existsSync(new URL('../src/pages/' + file + '.astro', import.meta.url)), false);
  }
});
