import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicBenefitRow } from '../src/data/clinic-benefits.ts';

test('a restriction ending does not end sales or imply a benefit has run out', () => {
  const row = clinicBenefitRow({
    id: 'clinic-entry-chiikawa-land-harajuku', end: '2026-12-12',
    storeEntry: { shopId: 'chiikawa-land-harajuku' },
    venueLabel: 'ちいかわらんど 原宿店',
  });
  assert.equal(row.endedOn, undefined);
  assert.equal(row.hasNotice, false);
  assert.deepEqual(row.notices, {});
});

test('a notice applies only to that benefit and venue, including when two venues share a city', () => {
  const shop = clinicBenefitRow({ storeEntry: { shopId: 'chiikawa-land-sapporo' }, venueLabel: 'ちいかわらんど 札幌パルコ店' });
  const popup = clinicBenefitRow({ id: 'chiikawa-clinic-sapporo-2026', end: '2027-01-05' });
  assert.equal(shop.notices.badge.announcedOn, '2026-12-13');
  assert.equal(shop.notices.badge.url, 'https://x.com/chiikawa_land/status/2131988185085612085');
  assert.equal(shop.notices.card, undefined);
  assert.equal(popup.hasNotice, false);
});

test('the Osaka pop-up closing and the permanent shop notices are independent', () => {
  const popup = clinicBenefitRow({ id: 'chiikawa-clinic-osaka-2026', end: '2026-12-09' });
  const shop = clinicBenefitRow({ storeEntry: { shopId: 'chiikawa-land-umeda' }, venueLabel: 'ちいかわらんど 大阪梅田店' });
  assert.equal(popup.endedOn, '2026-12-09');
  assert.equal(popup.hasNotice, false);
  assert.equal(shop.endedOn, undefined);
  assert.equal(shop.notices.pen.announcedOn, '2026-12-13');
  assert.notEqual(shop.notices.pen.url, shop.notices.badge.url);
});
