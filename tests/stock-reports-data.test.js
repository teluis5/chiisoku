import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { reports } = JSON.parse(readFileSync(new URL('../src/data/stock-reports.json', import.meta.url), 'utf8'));

test('stock reports have unique IDs, sources and product names within each report', () => {
  const ids = new Set();
  const sources = new Set();
  for (const report of reports) {
    assert.ok(!ids.has(report.id), report.id);
    ids.add(report.id);
    const source = `${report.storeId}:${report.sourceUrl}`;
    assert.ok(!sources.has(source), source);
    sources.add(source);
    const names = report.products.map(name => name.normalize('NFKC').replace(/\s+/gu, ' ').trim());
    assert.equal(new Set(names).size, names.length, report.id);
    assert.ok(names.length > 0, report.id);
  }
});

test('only planned restocks have a scheduled date', () => {
  for (const report of reports) {
    if (report.restockDate) {
      assert.equal(report.status, 'restock-announced', report.id);
      assert.match(report.restockDate, /^\d{4}-\d{2}-\d{2}$/, report.id);
    } else if (report.status === 'restock-announced') {
      // A post may announce a restock without specifying its date.
      assert.match(report.note, /実際の入荷.*未確認/, report.id);
    }
  }
});

test('X report timestamps match their post IDs to the second', () => {
  for (const report of reports) {
    const match = /^https:\/\/x\.com\/[^/]+\/status\/(\d+)$/.exec(report.sourceUrl);
    if (!match) continue;
    const posted = Number((BigInt(match[1]) >> 22n) + 1288834974657n);
    assert.equal(Math.floor(Date.parse(report.reportedAt) / 1000), Math.floor(posted / 1000), report.id);
  }
});
