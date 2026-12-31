import test from 'node:test';
import assert from 'node:assert/strict';
import { buildVisitPlan, moreVisitDates, visitDays, visitRows } from '../src/data/store-visit-schedule.ts';
import { mogumoguReservationEvents } from '../src/data/mogumogu-reservations.ts';
import { getTicketStatusPeriods } from '../src/data/events.ts';
import { tokyoDate } from '../src/data/store-notice-display.ts';

const today = '2026-12-23';
const kyoto = 'mogumogu-fushimi';
const mogumogu = (shop, id) => {
  const event = mogumoguReservationEvents.find(row => row.id === id);
  return buildVisitPlan(shop, [{
    periods: getTicketStatusPeriods(event), receptions: event.ticketReceptions, end: event.end,
  }], [], today);
};

test('only today, tomorrow, and the remaining weekend of a Monday-based week', () => {
  assert.deepEqual(visitDays(today), [today, '2026-12-24', '2026-12-26', '2026-12-27']);
  assert.deepEqual(visitDays('2026-12-25'), ['2026-12-25', '2026-12-26', '2026-12-27']);
  assert.deepEqual(visitDays('2026-12-26'), ['2026-12-26', '2026-12-27']);
  assert.deepEqual(visitDays('2026-12-27'), ['2026-12-27', '2026-12-28']);
  assert.deepEqual(visitDays('2026-12-28'), ['2026-12-28', '2026-12-29', '2027-01-02', '2027-01-03']);
  assert.deepEqual(visitDays('2026-12-31'), ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
});

test('Kyoto uses JST, weekend and holiday rules, and live dated exceptions', () => {
  const plan = mogumogu(kyoto, kyoto + '-reservations');
  const rows = visitRows(plan, today);
  assert.deepEqual(rows.map(r => r.relative), ['今日', '明日', '', '']);
  assert.deepEqual(rows.map(r => r.method), ['通常入店', '通常入店', '予約制', '予約制']);
  assert.deepEqual(rows.map(r => r.reception), ['—', '—', '12/25 20時〜', '12/26 20時〜']);
  assert.match(moreVisitDates(plan, today), /12\/25（金）　予約制　12\/24 20時〜/);
  assert.doesNotMatch(moreVisitDates(plan, today), /12\/26（土）/);
  const at = utc => visitRows(plan, tokyoDate(new Date(utc)))[0];
  assert.equal(at('2026-12-24T14:59:59Z').method, '通常入店');
  assert.equal(at('2026-12-24T15:00:00Z').reception, '12/24 20時〜');
  assert.equal(visitRows(plan, '2027-01-01')[0].reception, '12/31 20時〜');
  assert.equal(visitRows(plan, '2027-01-12')[0].method, '通常入店');
  assert.equal(visitRows(plan, '2027-02-11')[0].method, '予約制');
  assert.equal(visitRows(plan, '2028-01-03')[0].method, '未確認');
});

test('missing evidence stays unknown, exceptions never apply to another branch', () => {
  for (const id of ['mogumogu-otaru', 'chiikawa-yaki-nagoya', 'chiikawa-land-ikebukuro']) {
    assert.equal(visitRows(buildVisitPlan(id, [], [], today), today)[0].method, '未確認');
  }
  assert.equal(visitRows(buildVisitPlan('chiikawa-yaki-nagoya', [], [], today), today)[2].reception, '12/25 10時〜');
  const rows = visitRows(buildVisitPlan('chiikawa-yaki-makuhari', [], [], today), today);
  assert.deepEqual(rows.map(row => row.method), ['予約制', '予約制', '予約制', '予約制']);
  const bakery = buildVisitPlan('chiikawa-bakery-mini', [], [], today);
  assert.deepEqual(visitRows(bakery, '2027-01-01').map(row => row.method), ['休業', '休業', '未確認']);
});

test('holiday exceptions and lottery deadlines apply only to their own shop and dates', () => {
  const nagoya = buildVisitPlan('chiikawa-yaki-nagoya', [], [], today);
  assert.equal(visitRows(nagoya, '2026-12-30')[0].method, '予約制');
  assert.equal(visitRows(nagoya, '2026-12-31')[0].method, '休業');
  assert.equal(visitRows(nagoya, '2027-01-01')[0].method, '休業');
  assert.equal(visitRows(nagoya, '2027-01-02')[0].reception, '1/1 10時〜');
  assert.equal(visitRows(nagoya, '2027-01-04')[0].method, '予約制');
  assert.match(moreVisitDates(nagoya, '2027-01-04'), /1\/6（水）　予約制　1\/5 10時〜/);
  assert.equal(visitRows(nagoya, '2027-01-26')[0].reception, '1/25 10時〜');
  assert.equal(visitRows(nagoya, '2027-01-27')[0].method, '未確認');
  assert.equal(visitRows(nagoya, '2027-01-30')[0].method, '未確認');
  const kyotoNishiki = buildVisitPlan('baby-castella-nishiki', [], [], today);
  assert.equal(visitRows(kyotoNishiki, '2026-12-27')[0].reception, '抽選締切 12/12 18時');
  assert.equal(visitRows(kyotoNishiki, '2026-12-27')[1].reception, '抽選締切 12/19 18時');
  assert.equal(visitRows(kyotoNishiki, '2027-01-04')[0].reception, '1/3 20時〜');
  assert.equal(visitRows(kyotoNishiki, '2027-01-31')[0].method, '予約制');
  assert.equal(visitRows(kyotoNishiki, '2027-02-01')[0].method, '未確認');
});

test('Makuhari year-end admission has confirmed daily bookings, an opening-hour exception, free dates, and conflicting dates', () => {
  const plan = buildVisitPlan('chiikawa-yaki-makuhari', [], [], today);
  const row = day => visitRows(plan, day)[0];
  assert.equal(row('2026-12-31').reception, '12/30 10時〜');
  assert.equal(row('2027-01-01').method, '9〜10時 店頭整理券・10時以降 予約制');
  assert.equal(row('2027-01-01').reception, '予約分 12/31 10時〜');
  assert.equal(row('2027-01-02').reception, '1/1 10時〜');
  assert.equal(row('2027-01-11').method, '予約制');
  assert.equal(row('2027-01-12').method, '通常入店');
  assert.equal(row('2027-01-21').method, '通常入店');
  assert.equal(row('2027-01-22').method, '予約制の案内あり（要公式確認）');
  assert.equal(row('2027-01-25').reception, '1/24 10時〜');
  assert.equal(row('2027-01-26').method, '予約制');
  assert.equal(row('2027-01-27').method, '未確認');
});

test('same-day restrictions override a booking only today, with linked announcement time', () => {
  const day = '2026-12-26';
  const limit = { date: day, title: '混雑のため入場を制限', announcedAt: day + 'T10:25:00+09:00', url: 'https://example.org/1' };
  const ended = { ...limit, title: '当日分の整理券を配布終了', announcedAt: day + 'T15:26:00+09:00', url: 'https://example.org/2' };
  const plan = buildVisitPlan(kyoto, [], [limit], today);
  assert.equal(visitRows(plan, day)[0].method, '入場制限');
  plan.notices.push(ended);
  assert.equal(visitRows(plan, '2026-12-25')[1].method, '予約制');
  const first = visitRows(plan, day)[0];
  assert.equal(first.method, '整理券終了');
  assert.equal(first.notice.url, ended.url);
  assert.equal(first.notice.announcedAt, ended.announcedAt);
  assert.equal(visitRows(plan, '2026-12-27')[0].method, '予約制');
});

test('a conditional second round is never shown as an unconditional opening', () => {
  const plan = mogumogu('mogumogu-kamakura', 'chiikawa-mogumogu-kamakura-2026');
  const rows = visitRows(plan, today);
  assert.equal(rows[0].method, '抽選制');
  assert.equal(rows[1].reception, '空き枠のみ 12/23 20時〜');
  const january = visitRows(plan, '2027-01-12')[0];
  assert.equal(january.method, '抽選制');
  assert.equal(january.reception, '抽選締切 12/31 18時');
  assert.equal(visitRows(plan, '2027-01-31')[0].reception, '抽選締切 1/14 18時');
  assert.equal(visitRows(plan, '2027-02-01')[0].method, '未確認');
});

test('venue scope, different time slots and explicit free dates are preserved', () => {
  const start = today, end = '2026-12-24';
  const ticket = { start, end: start, status: 'required' };
  const event = { end, scope: '新商品エリア', periods: [ticket, { start: end, end, status: 'free' }],
    receptions: ['09:00', '10:00'].map(at => ({ day: start, at, label: '先着', visit: start })) };
  const rows = visitRows(buildVisitPlan('shop', [event], [], today), today);
  assert.equal(rows[0].method, '一部売場のみ');
  assert.equal(rows[0].reception, '時間帯別');
  assert.equal(rows[1].method, '通常入店');
  assert.equal(rows[2].method, '未確認');
});
