import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mercariSearchUrl, releaseMercariUrl } from '../src/data/mercari-search.ts';
import { releaseProducts } from '../src/data/release-catalog.ts';
import { trackLink } from '../src/scripts/analytics.ts';

test('発売日を日本時間で判定し、食品・検索語のない商品・日付不明の商品を除く', () => {
  const item = { date: '2026-12-19', category: '雑貨', mercariKeyword: '白雪姫 & りんご' };
  const day = Date.parse('2026-12-18T15:00:00Z');
  assert.equal(releaseMercariUrl(item, day - 1), null);
  const url = new URL(releaseMercariUrl(item, day));
  assert.equal(url.origin + url.pathname, 'https://jp.mercari.com/search');
  assert.deepEqual([...url.searchParams], [['keyword', item.mercariKeyword], ['status', 'on_sale']]);
  for (const override of [{ category: '食品' }, { mercariKeyword: ' ' }, { mercariKeyword: undefined }, { date: '' }]) {
    assert.equal(releaseMercariUrl({ ...item, ...override }, day), null);
  }
});

test('新商品カタログの対象10商品は個別の検索先を持ち、公式の販売先と混在しない', () => {
  const urls = new Set();
  for (const product of releaseProducts) {
    const url = releaseMercariUrl(product, Date.parse('2026-12-25T00:00:00+09:00'));
    assert.ok(product.sales.every(({ url }) => !new URL(url).hostname.endsWith('mercari.com')));
    if (url) urls.add(url);
  }
  assert.equal(urls.size, 10);
});

test('メルカリへの検索クリックは購入成果・公式リンクと区別し、検索語を計測に渡さない', t => {
  const events = [];
  class Link extends URL {
    dataset = { salesChannel: 'mercari', linkPosition: 'release_catalog' };
    closest() { return this; }
  }
  const globals = {
    Element: Link,
    location: new URL('https://chiisoku.com/guides/releases/?series=circus'),
    document: { documentElement: { dataset: { admin: 'false' } } },
    window: { gtag: (...args) => events.push(args) },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true });
  }
  const target = new Link(mercariSearchUrl('ちいプラ ハチワレと自転車'));
  trackLink({ type: 'click', target });
  trackLink({ type: 'click', target, defaultPrevented: true });
  globals.document.documentElement.dataset.admin = 'true';
  trackLink({ type: 'click', target });
  assert.equal(events.length, 1);
  const [kind, name, { send_to, ...fields }] = events[0];
  assert.equal(kind, 'event');
  assert.equal(name, 'mercari_search_click');
  assert.deepEqual(fields, { source_path: '/guides/releases/', sales_channel: 'mercari', link_position: 'release_catalog' });
});
