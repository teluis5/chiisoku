import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../src/server/push-worker.js';

function envFor(state) {
  return { DB: {
    prepare(sql) {
      if (sql.includes(' FROM state ')) return { async all() { return { results: state }; } };
      assert.match(sql, /FROM official_market_events/);
      return { async all() { return { results: [] }; } };
    },
  } };
}

test('public market health distinguishes pending, failed, stale and recent checks', async () => {
  const last = ms => ({ key: 'official-market-last-success', value: String(ms) });
  const error = { key: 'official-market-last-error', value: 'Private details' };
  for (const [state, status] of [
    [[], 'pending'],
    [[error], 'unavailable'],
    [[last(Date.now()), error], 'unavailable'],
    [[last(Date.now() - 16 * 60 * 60_000)], 'stale'],
    [[last(Date.now() - 12 * 60 * 60_000)], 'ready'],
    [[last(Date.now())], 'ready'],
  ]) {
    const response = await worker.fetch(new Request('https://notify.chiisoku.com/market-events'), envFor(state));
    const body = await response.json();
    assert.equal(body.status, status);
    assert.equal(JSON.stringify(body).includes('Private details'), false);
  }
});

test('new venue IDs are advertised to the static site before the first receipt window', async () => {
  const response = await worker.fetch(new Request('https://notify.chiisoku.com/ticket-capabilities'), {});
  const body = await response.json();
  assert.ok(body.events.includes('omiya-popup-2026'));
  assert.ok(body.events.includes('mizonokuchi-popup-2026'));
});

test('store listing is opt-in and uses the last successful check, separate from history', async () => {
  const checked = Date.now();
  const env = envFor([{ key: 'official-market-last-success', value: String(checked) }]);
  const original = env.DB.prepare;
  const product = { title: '再入荷一覧の商品', preorder: 0, product_url: 'https://chiikawamarket.jp/products/123' };
  let reads = 0;
  env.DB.prepare = sql => {
    if (!sql.includes('FROM official_market_products')) return original(sql);
    reads++;
    assert.match(sql, /p.available = 1 AND p.checked_at = \?1/);
    return { bind(ms) {
      assert.equal(ms, checked);
      return { async all() { return { results: [product] }; } };
    } };
  };
  const url = 'https://notify.chiisoku.com/market-events';
  const feed = await (await worker.fetch(new Request(url), env)).json();
  assert.equal(reads, 0);
  assert.equal(feed.listings, undefined);
  const page = await (await worker.fetch(new Request(url + '?listings=1'), env)).json();
  assert.deepEqual(page.listings, [product]);
  assert.deepEqual(page.events, []);
  assert.equal(page.truncated, false);
  assert.equal(page.lastCheckedAt, checked);
});
