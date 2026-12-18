import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalog = readJson('../src/data/clinic-stock-catalog.json');
const stock = readJson('../src/data/stock-reports.json');
const normalize = value => value.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();

test('clinic goods have unique names and categories', () => {
  assert.ok(catalog.length > 0);
  assert.equal(new Set(catalog.map(item => normalize(item.name))).size, catalog.length);
  for (const item of catalog) {
    assert.ok(item.name && item.category);
  }
});

test('published clinic goods retain an official venue source', () => {
  const names = new Set(catalog.map(item => normalize(item.name)));
  const reports = [
    ...Object.values(stock.clinicInventory ?? {}),
    ...Object.values(stock.clinicInventoryHistory ?? {}).flat(),
  ];
  for (const report of reports) {
    if (report.soldOutProducts.some(name => names.has(normalize(name)))) {
      assert.match(report.sourceUrl, /^https:\/\/x\.com\/(?:kiddyevent|chiikawa_land)\/status\/\d+$/);
      assert.ok(Number.isFinite(Date.parse(report.reportedAt)));
    }
  }
});
