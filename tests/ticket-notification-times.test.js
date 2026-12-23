import assert from 'node:assert/strict';
import test from 'node:test';
import { individualStarts, noNotificationTime, notificationDayLabels, receptionStart, upcomingNotificationTimes } from '../src/data/ticket-notification-times.ts';
import { dueTicketJobs } from '../src/server/push-worker.js';

const when = value => Date.parse(value + '+09:00');
const day = '2027-01-01';
const event = { periods: [{ start: '2027-01-02', end: '2027-01-02', status: 'free' }] };

test('individual dates include confirmed LINE slots and omit conditional, untimed and free-entry rows', () => {
  const confirmed = { day, at: '09:00', notify: false, visit: day };
  assert.deepEqual(individualStarts(event, [
    confirmed, { ...confirmed, conditional: true }, { ...confirmed, at: '' }, { ...confirmed, visit: '2027-01-02' },
  ]), [receptionStart(confirmed)]);
  assert.match(noNotificationTime([]), /未定/);
});

test('displayed JST dates match the Worker across midnight and remove each elapsed reminder', () => {
  const row = { id: 'midnight', title: '会場', description: '整理券', individualOnly: true, day, at: '00:05' };
  const start = receptionStart(row);
  const times = [start, start];
  const labels = now => notificationDayLabels(upcomingNotificationTimes(times, when(now)));
  const before = labels('2026-12-31T23:54:59');
  assert.equal(before.length, 2);
  assert.match(before[0], /2026年12月31日.*23:55$/);
  assert.match(before[1], /2027年1月1日.*00:00$/);
  assert.deepEqual(labels('2026-12-31T23:55:00'), [before[1]]);
  assert.deepEqual(labels('2027-01-01T00:00:00'), []);
  const hits = [];
  for (let tick = start - 15 * 60_000; tick <= start; tick += 60_000) {
    if (dueTicketJobs(tick, [row]).some(job => job.watch === 'event/midnight')) hits.push(tick);
  }
  assert.deepEqual(hits, [when('2026-12-31T23:55:00'), when('2027-01-01T00:00:00')]);
  assert.match(noNotificationTime(times), /過ぎました/);
});

test('multiple receptions on the same day have one sorted list of distinct notification times', () => {
  const starts = ['10:05', '10:00', '10:00'].map(at => receptionStart({ day, at }));
  const result = notificationDayLabels(upcomingNotificationTimes(starts, when('2027-01-01T09:00:00')));
  assert.equal(result.length, 1);
  assert.match(result[0], /09:50・09:55・10:00$/);
});
