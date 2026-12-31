import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSoldOutSearch, mercariSearchUrl, releaseMercariUrl } from '../src/data/mercari-search.ts';
import { releaseProducts } from '../src/data/release-catalog.ts';
import { filterSoldOutLinks, searchedCharacter } from '../src/data/store-stock-display.ts';

const date = '2026-12-21T20:30:13+09:00';
const later = '2026-12-22T13:00:00+09:00';
const sourceUrl = 'https://x.com/chiikawa_land/status/123';
const sold = { reportedAt: date, sourceUrl, status: 'sold-out-reported' };
const restock = { ...sold, reportedAt: later, status: 'restock-announced' };
const title = 'クリスマスの精マスコット';
const variant = (name, ...events) => ({ name, raw: title + '（' + name + '）', events: events.length ? events : [sold] });
const shop = (storeId, ...variants) => ({ storeId, variants });
const item = (...stores) => ({ id: 'i-123', name: title, stores });

test('only the sold-out characters at the named shop have a public search link', () => {
  const get = buildSoldOutSearch([item(
    shop('a', variant('ハチワレ'), variant('うさぎ', sold, restock)),
    shop('b', variant('うさぎ'), variant('ハチワレ', { ...restock, reportedAt: date }, sold))
  )], {});
  assert.deepEqual(get('a', 'i-123').map(c => c.character), ['ハチワレ']);
  assert.deepEqual(get('b', 'i-123').map(c => c.character), ['うさぎ']);
  assert.deepEqual(get('a', 'i-999'), []);
  const url = new URL(get('a', 'i-123')[0].url);
  assert.equal(url.origin + url.pathname, 'https://jp.mercari.com/search');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    keyword: 'クリスマスの精 マスコット ハチワレ', status: 'on_sale', exclude_keyword: 'セット',
    afid: '6029139991',
  });
});

test('search links start with the Ambassador ID and encoded keyword, preserving all filters', () => {
  const urls = releaseProducts.map(p => releaseMercariUrl(p, Date.parse('2026-12-31T00:00:00+09:00'))).filter(Boolean);
  assert.ok(urls.length);
  const keyword = 'テスト?&afid=other マスコット';
  const mascot = mercariSearchUrl(keyword);
  for (const href of [...urls, mascot, mercariSearchUrl('ポーチ')]) {
    const url = new URL(href);
    assert.equal(url.origin + url.pathname, 'https://jp.mercari.com/search');
    assert.equal(url.searchParams.get('status'), 'on_sale');
    assert.deepEqual(url.searchParams.getAll('afid'), ['6029139991']);
    assert.ok(href.startsWith('https://jp.mercari.com/search?afid=6029139991&keyword='));
  }
  assert.equal(new URL(mascot).searchParams.get('keyword'), keyword);
  assert.equal(new URL(mascot).searchParams.get('exclude_keyword'), 'セット');
  assert.equal(mercariSearchUrl('てきすお'),
    'https://jp.mercari.com/search?afid=6029139991&keyword=%E3%81%A6%E3%81%8D%E3%81%99%E3%81%8A&status=on_sale');
});

test('a restock for the whole product, or a newer image for this design, supersedes an earlier notice', () => {
  const get = buildSoldOutSearch([item(
    shop('a', variant('うさぎ'), { raw: title, events: [restock] }),
    shop('b', variant('うさぎ'), variant('ちいかわ'))
  )], { imageStockSnapshots: [{ storeId: 'b', reportedAt: later, items: [
    { name: title + '（うさぎ）', status: 'uncertain' },
  ] }] });
  assert.deepEqual(get('a', 'i-123'), []);
  assert.deepEqual(get('b', 'i-123').map(c => c.character), ['ちいかわ']);
});

test('temporary venue cards and character filters stay scoped to the exact design', () => {
  const names = ['ポシェットの鎧さん', 'オデ', 'カブトムシ', 'あのこ'];
  const get = buildSoldOutSearch([item(shop('venue', ...names.map(name => variant(name))))], {});
  const links = get('venue', 'i-123').map(c => ({dataset: {searchCharacter: c.character}}));
  assert.equal(links.length, 4);
  for (const name of names) {
    const choice = searchedCharacter(name);
    assert.equal(choice, name);
    filterSoldOutLinks({querySelectorAll: () => links}, choice);
    assert.deepEqual(links.filter(l => !l.hidden).map(l => l.dataset.searchCharacter), [name]);
    assert.deepEqual(get('venue', 'i-123', {name: variant(name).raw, reportedAt: date}).map(c => c.character), [name]);
    assert.deepEqual(get('venue', 'i-123', {name: variant(name).raw, reportedAt: later}), []);
  }
});

test('no referral from an ambiguous design, food, an unverified source or a superseded clinic board', () => {
  const get = buildSoldOutSearch([
    item(shop('a', variant('うさぎ・ラッコ'), variant('ラッコ', { ...sold, sourceUrl: 'https://example.org/' }),
      { raw: 'クッキー入りポーチ（ちいかわ）', name: 'ちいかわ', events: [sold] })),
    { ...item(shop('chiikawa-clinic-a', variant('うさぎ'))), name: '歯なみんなのマスコット' },
  ], {clinicInventory: { 'chiikawa-clinic-a': { reportedAt: later, soldOutProducts: [] } }});
  assert.deepEqual(get('a', 'i-123'), []);
  assert.deepEqual(get('chiikawa-clinic-a', 'i-123'), []);
});

test('catalog links start on the Japanese release date and exclude food and unspecified searches', () => {
  const p = { date: '2026-12-19', category: '雑貨', mercariKeyword: 'ちいぽけ 白雪姫' };
  const start = Date.parse('2026-12-18T15:00:00Z');
  assert.equal(releaseMercariUrl(p, start - 1), null);
  assert.equal(new URL(releaseMercariUrl(p, start)).searchParams.get('keyword'), p.mercariKeyword);
  assert.equal(releaseMercariUrl({...p, category: '食品'}, start), null);
  assert.equal(releaseMercariUrl({...p, mercariKeyword: ''}, start), null);
  assert.ok(releaseProducts.some(p => releaseMercariUrl(p, start)));
  for (const p of releaseProducts) if (p.category === '食品') assert.equal(releaseMercariUrl(p, start), null);
});
