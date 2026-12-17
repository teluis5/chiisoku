import test from 'node:test';
import assert from 'node:assert/strict';
import { clinicRange, clinicRows, storeSegments } from '../src/data/clinic-timeline.ts';

const venue = { start: '2026-11-27', end: '2027-01-11' };
const first = {
  start: '2026-12-11', end: '2026-12-14',
  storeEntry: { shopId: 'ikebukuro', salesStart: '2026-11-27' },
};
const second = {
  start: '2026-12-18', end: '2026-12-20',
  storeEntry: { shopId: 'ikebukuro', salesStart: '2026-12-18', endTime: '14:00' },
};
const umeda = {
  start: '2026-12-11', end: '2026-12-16',
  storeEntry: { shopId: 'umeda', salesStart: '2026-12-11' },
};

const dayIndex = date => (Date.parse(date) - Date.parse('2026-11-27')) / 86400000;

test('admissions and sales share one continuous row in chronological order', () => {
  const row = clinicRows([second, first], '2026-12-17', '10:00', true).rows[0];
  assert.deepEqual(storeSegments(row, dayIndex, 46), [
    { from: 0, to: 14 },
    { from: 14, to: 18, admission: first },
    { from: 18, to: 21 },
    { from: 21, to: 24, admission: second },
    { from: 24, to: 46 },
  ]);
});

test('a one-day restriction takes exactly one cell and sales fill it after it ends', () => {
  const entry = { ...second, end: second.start };
  const segments = date => storeSegments(clinicRows([entry], date, '10:00', false).rows[0], dayIndex, 46);
  assert.deepEqual(segments('2026-12-18'), [{ from: 21, to: 22, admission: entry }, { from: 22, to: 46 }]);
  assert.deepEqual(segments('2026-12-19'), [{ from: 21, to: 46 }]);
});

test('one sales row per shop, independent of admission history and input order', () => {
  for (const history of [false, true]) {
    const { rows, finished } = clinicRows([second, first, umeda], '2026-12-17', '10:00', history);
    assert.deepEqual(rows.map(row => row.start), ['2026-11-27', '2026-12-11']);
    assert.equal(rows[0].event, first);
    assert.equal(rows[0].end, undefined);
    assert.equal(rows[0].periods.length, history ? 2 : 1);
    assert.equal(rows[1].periods.length, history ? 1 : 0);
    assert.equal(finished.length, 2);
  }
  assert.equal(clinicRows([second], '2026-12-17', '10:00', false).rows[0].start, '2026-12-18');
});

test('the final admission time hides only the restriction', () => {
  const at = time => clinicRows([second], '2026-12-20', time, false).rows[0];
  assert.equal(at('13:59').periods.length, 1);
  assert.equal(at('14:00').periods.length, 0);
  assert.equal(at('14:00').past, false);
});

test('open sales outlive the last venue and keep today within the displayed range', () => {
  const events = [venue, first, second, umeda];
  for (const date of ['2026-12-22', '2027-01-12', '2027-02-15']) {
    const today = Date.parse(date);
    const { start, end } = clinicRange(events, today);
    assert.equal(start, Date.parse(first.storeEntry.salesStart));
    assert.ok(end > today);
    const { rows, storeCount } = clinicRows(events, date, '00:00', false);
    assert.equal(storeCount, 2);
    assert.equal(rows.length, date === '2026-12-22' ? 3 : 2);
    assert.ok(rows.every(row => !row.past && row.periods.length === 0));
  }
});

test('a published last sales day is inclusive and can be shown in history', () => {
  const item = { ...first, storeEntry: { ...first.storeEntry, salesEnd: '2026-12-28' } };
  assert.equal(clinicRows([item], '2026-12-28', '23:59', false).storeCount, 1);
  assert.equal(clinicRows([item], '2026-12-29', '00:00', false).storeCount, 0);
  assert.equal(clinicRows([item], '2026-12-29', '00:00', true).rows[0].past, true);
  assert.equal(clinicRange([item], Date.parse('2027-01-12')).end, Date.parse('2026-12-28'));
});
