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
    [[last(Date.now() - 120 * 60_000)], 'stale'],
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
