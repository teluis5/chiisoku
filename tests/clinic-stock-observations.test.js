import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicObservationGroups, formatClinicObservationTime } from '../src/data/clinic-stock-observations.ts';

const venues = [
  { id: 'chiikawa-land-yokohama', name: '横浜店', kind: 'ちいかわらんど' },
  { id: 'chiikawa-clinic-tokyo-2026', name: '東京駅', kind: '特設会場' },
];
const url = n => 'https://x.com/chiikawa_land/status/' + n;
const date = '2026-12-18T09:48:00+09:00';
const snap = (status, overrides = {}) => ({
  storeId: venues[0].id, reportedAt: date, sourceUrl: url(1), keywords: ['ちいかわクリニック'],
  items: [{ name: 'お薬手帳＆診察券カバー', status }], ...overrides,
});
test('explicit observations show timestamp, venue and status, with later reports winning', () => {
  const result = clinicObservationGroups({ imageStockSnapshots: [
    snap('available-reported'), snap('sold-out-reported', { reportedAt: '2026-12-18T12:00:00+09:00', sourceUrl: url(2) }),
    snap('limited-reported', { storeId: venues[1].id }),
  ] }, venues, ['お薬手帳＆診察券カバー']);
  assert.equal(result.length, 1);
  assert.equal(result[0].latest.status, 'sold-out-reported');
  assert.equal(result[0].venueCount, 2);
  assert.equal(result[0].observations.length, 3);
  assert.equal(result[0].observations[1].status, 'available-reported');
  assert.equal(result[0].observations[2].status, 'limited-reported');
  assert.equal(formatClinicObservationTime(date), '2026/12/18 09:48');
});
test('unlabelled, unrelated, invalid and non-official records cannot imply availability', () => {
  const result = clinicObservationGroups({ imageStockSnapshots: [
    snap('unknown'), snap('available-reported', { keywords: [], items: [{ name: '別商品', status: 'available-reported' }] }),
    snap('available-reported', { sourceUrl: 'https://example.com/status/1' }),
    snap('available-reported', { reportedAt: 'invalid' }),
  ] }, venues, ['お薬手帳＆診察券カバー']);
  assert.deepEqual(result, []);
});
test('legacy sold-out reports and conflicting same-time records are handled conservatively', () => {
  const result = clinicObservationGroups({
    clinicInventory: { [venues[0].id]: { reportedAt: date, sourceUrl: url(1), soldOutProducts: ['お薬手帳＆診察券カバー'] } },
    imageStockSnapshots: [snap('available-reported')],
  }, venues, ['お薬手帳＆診察券カバー']);
  assert.equal(result[0].latest.status, 'uncertain');
});
test('legacy variants remain distinct and historical reports are retained when no current report exists', () => {
  const result = clinicObservationGroups({ clinicInventoryHistory: {
    [venues[0].id]: [{ reportedAt: date, sourceUrl: url(1), soldOutProducts: ['カバー（ナース）', 'カバー（ちいかわ）'] }],
  } }, venues, ['カバー']);
  assert.equal(result.length, 2);
});

test('compatible status labels are preserved together at the same venue and time', () => {
  const result = clinicObservationGroups({ imageStockSnapshots: [
    snap('sold-out-reported'), snap('restock-announced'),
  ] }, venues, ['お薬手帳＆診察券カバー']);
  assert.deepEqual(new Set(result[0].latestStatuses), new Set(['sold-out-reported', 'restock-announced']));
  assert.equal(result[0].observations.length, 2);
  const conflict = clinicObservationGroups({ imageStockSnapshots: [
    snap('available-reported'), snap('sold-out-reported', { sourceUrl: url(2) }), snap('restock-announced'),
  ] }, venues, ['お薬手帳＆診察券カバー']);
  assert.deepEqual(conflict[0].latestStatuses, ['uncertain']);
  assert.deepEqual(conflict[0].latest.sources, [url(1), url(2)]);
});

test('explicit clinic reports from the shared stock database appear without unrelated goods', () => {
  const result = clinicObservationGroups({ reports: [
    { storeId: venues[0].id, status: 'sold-out-reported', reportedAt: date, sourceUrl: url(1),
      products: ['ちいかわクリニック 巾着ポーチ', '別シリーズ 巾着ポーチ'] },
  ] }, venues, []);
  assert.equal(result.length, 1);
  assert.equal(result[0].name, '巾着ポーチ');
  assert.equal(result[0].latest.status, 'sold-out-reported');
});

test('all official links survive a conflict involving repeated statuses', () => {
  const result = clinicObservationGroups({ imageStockSnapshots: [
    snap('available-reported'), snap('available-reported', { sourceUrl: url(2) }),
    snap('sold-out-reported', { sourceUrl: url(3) }),
  ] }, venues, ['お薬手帳＆診察券カバー']);
  assert.deepEqual(result[0].latest.sources, [url(1), url(2), url(3)]);
});
