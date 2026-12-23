import test from 'node:test';
import assert from 'node:assert/strict';
import { splitStoreNotices, tokyoDate } from '../src/data/store-notice-display.ts';

test('shows the latest daily notice and recent benefits and reservations', () => {
  const notices = [
    { date: '2026-12-14', tag: '当日限り', title: '整理券の配布終了' },
    { date: '2026-12-04', tag: '入店予約', title: '年末年始は毎日予約制' },
    { date: '2026-11-28', tag: '配布終了', title: '3周年記念の特典は終了' },
    { date: '2026-12-17', tag: '当日限り', title: '混雑による入場制限' },
    { date: '2026-12-17', tag: '当日限り', title: '整理券の配布終了' },
  ];
  const { current, archive } = splitStoreNotices(notices, '2026-12-17');
  assert.deepEqual(current.map(n => n.title), [
    '混雑による入場制限', '整理券の配布終了', '年末年始は毎日予約制', '3周年記念の特典は終了',
  ]);
  assert.deepEqual(archive.map(n => n.date), ['2026-12-14']);
  assert.equal(notices[0].date, '2026-12-14');
});

test('visit information outranks a more recent benefit notice, including after regrouping', () => {
  const notices = ['配布終了', '新商品', '営業時間', '入店予約'].map((tag, i) => ({
    date: '2026-12-' + (23 - i), tag, title: tag,
  }));
  const { current } = splitStoreNotices(notices, '2026-12-23');
  assert.deepEqual(current.map(n => n.tag), ['営業時間', '入店予約', '新商品', '配布終了']);
  assert.deepEqual(splitStoreNotices(current, '2026-12-24').current, current);
});

test('daily notices move to history at midnight even without a replacement', () => {
  const ticket = { date: '2026-12-18', tag: '当日限り', title: '当日分の整理券を配布終了' };
  const entry = { ...ticket, tag: '入店予約', showUntil: '2026-12-19' };
  assert.deepEqual(splitStoreNotices([ticket, ticket], ticket.date).current, [ticket]);
  assert.deepEqual(splitStoreNotices([ticket, entry], '2026-12-19').current, [entry]);
  assert.deepEqual(splitStoreNotices([ticket, entry], '2026-12-20').current, []);
});

test('moves a notice into the archive exactly 30 calendar days later', () => {
  const notice = { date: '2026-11-28', tag: '配布終了', title: '特典' };
  assert.equal(splitStoreNotices([notice], '2026-12-27').current.length, 1);
  assert.equal(splitStoreNotices([notice], '2026-12-28').archive.length, 1);
  assert.equal(splitStoreNotices([notice], '2026-12-29').archive.length, 1);
});

test('keeps the reservation notice visible through the end of its stated period', () => {
  const notice = { date: '2026-12-04', tag: '入店予約', title: '年末年始',
    showUntil: '2027-01-11' };
  assert.equal(splitStoreNotices([notice], '2027-01-03').current.length, 1);
  assert.equal(splitStoreNotices([notice], '2027-01-11').current.length, 1);
  assert.equal(splitStoreNotices([notice], '2027-01-12').archive.length, 1);
});

test('derives the date in Japan even when UTC is on the previous day', () => {
  assert.equal(tokyoDate(new Date('2026-12-16T14:59:59Z')), '2026-12-16');
  assert.equal(tokyoDate(new Date('2026-12-16T15:00:00Z')), '2026-12-17');
});

test('handles no notices and keeps undated notices in the archive', () => {
  assert.deepEqual(splitStoreNotices([], '2026-12-17'), { current: [], archive: [] });
  const groups = splitStoreNotices([{ date: '', tag: 'お知らせ', title: '日付未確認' }], '2026-12-17');
  assert.equal(groups.current.length, 0);
  assert.equal(groups.archive.length, 1);
});
