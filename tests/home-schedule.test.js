import assert from 'node:assert/strict';
import { test } from 'node:test';
import { featureLayout, selectFeatures, shortDay, weeklyOpenings } from '../src/data/home-schedule.ts';

const event = {
  title: '会場特集', url: '/tickets/example/', start: '2026-12-30', end: '2027-01-02',
  priority: 0, override: false, reminderIds: [], image: { url: '/example.jpg' }, venue: '東京',
};

test('editorial covers only lead within their JST window, leaving future events available', () => {
  const cover = { ...event, title: '特集', headline: '表紙', override: true, end: '2026-12-31' };
  const items = [event, cover];
  const first = day => selectFeatures(items, [], day)[0];
  assert.equal(first('2026-12-29'), event);
  assert.equal(first('2026-12-30'), cover);
  assert.equal(featureLayout(first('2026-12-31')), 'cover');
  assert.equal(featureLayout(first('2027-01-01')), 'ticket');
  assert.equal(first('2027-01-02'), event);
  assert.equal(first('2027-01-03'), undefined);
});

test('series keep running without using a venue photo past the photo end date', () => {
  const series = { ...event, venue: undefined, imageEnd: '2026-12-31' };
  const layout = day => featureLayout(selectFeatures([series], [], day)[0]);
  assert.equal(layout('2026-12-31'), 'cover');
  assert.equal(layout('2027-01-01'), 'illustration');
  assert.ok(series.image);
});

test('weekly openings prefer different days and stop at Sunday, including over New Year', () => {
  const a = { start: '2026-12-31', id: 'a' };
  const b = { ...a, id: 'b' };
  const sunday = { start: '2027-01-03', id: 'c' };
  const monday = { start: '2027-01-04', id: 'd' };
  const items = [monday, a, b, sunday];
  assert.deepEqual(weeklyOpenings(items, a.start), [a, sunday]);
  assert.deepEqual(weeklyOpenings([a, b, monday], a.start), [a, b]);
  assert.deepEqual(weeklyOpenings(items, sunday.start), [sunday]);
  assert.deepEqual(weeklyOpenings(items, monday.start), [monday]);
  assert.deepEqual(weeklyOpenings(items, '2027-01-05'), []);
  assert.deepEqual(shortDay(sunday.start), { date: '1.03', weekday: '日' });
});
