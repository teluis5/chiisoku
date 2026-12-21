import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicBenefitRow } from '../src/data/clinic-benefits.ts';
import { events } from '../src/data/events.ts';

test('a restriction ending does not end sales or imply a benefit has run out', () => {
  const row = clinicBenefitRow({
    id: 'clinic-entry-test-no-notice', end: '2026-12-12',
    storeEntry: { shopId: 'test-no-notice' },
    venueLabel: '告知がない店舗',
  });
  assert.equal(row.endedOn, undefined);
  assert.equal(row.hasNotice, false);
  assert.deepEqual(row.notices, {});
});

test('a later shop notice stays separate from the end of the entry restriction', () => {
  const shop = clinicBenefitRow({
    id: 'clinic-entry-chiikawa-land-harajuku', end: '2026-12-12',
    storeEntry: { shopId: 'chiikawa-land-harajuku' }, venueLabel: 'ちいかわらんど 原宿店',
  });
  assert.equal(shop.endedOn, undefined);
  assert.equal(shop.hasNotice, true);
  assert.equal(shop.notices.pen.announcedOn, '2026-12-19');
  assert.equal(shop.notices.pen.url, 'https://x.com/chiikawa_land/status/2134141272554340792');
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

test('the actual closed Osaka venue is separated while its permanent shop stays open-ended', () => {
  const popup = events.find(event => event.id === 'chiikawa-clinic-osaka-2026');
  assert.equal(clinicBenefitRow(popup, '2026-12-18').endedOn, '2026-12-09');
  const shop = clinicBenefitRow({
    id: 'clinic-entry-umeda', venueLabel: 'ちいかわらんど 大阪梅田店',
    end: '2026-12-16', storeEntry: { shopId: 'chiikawa-land-umeda', salesStart: '2026-12-11' },
  }, '2026-12-18');
  assert.equal(shop.endedOn, undefined);
  assert.equal(clinicBenefitRow(popup, '2026-12-09').endedOn, undefined);
});

test('Ikebukuro badge end notice links to the official announcement', () => {
  const row = clinicBenefitRow({
    storeEntry: { shopId: 'chiikawa-land-ikebukuro' }, venueLabel: 'ちいかわらんど 池袋パルコ店',
  });
  assert.deepEqual(row.notices.badge, {
    announcedOn: '2026-12-17',
    url: 'https://x.com/chiikawa_land/status/2133426166862324223',
  });
  assert.equal(row.notices.card, undefined);
});
