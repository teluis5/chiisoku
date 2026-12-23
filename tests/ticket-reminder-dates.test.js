import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker, { dueTicketJobs, ticketPushMessage } from '../src/server/push-worker.js';
import reminders from '../src/data/ticket-reminders.json' with { type: 'json' };
import { admissionLabel, isTicketReminderDay } from '../src/data/ticket-reminder-dates.js';

const pocket = (venue) => `chiikawa-pocket5-${venue}-2026`;
const addedVenues = ['mizonokuchi-popup-2026', 'omiya-popup-2026'];
const active = (day) => reminders.filter((event) =>
  isTicketReminderDay(event.id, day, event.firstReminderDate, event.lastReminderDate)
).map(({ id }) => id);

test('reminder dates follow the next JST admission day, even at year end', () => {
  assert.deepEqual(active('2026-12-29'), [pocket('ikebukuro'), pocket('sendai'), pocket('tennoji')]);
  assert.deepEqual(active('2026-12-30'), [pocket('ikebukuro'), pocket('sendai')]);
  assert.deepEqual(active('2026-12-31'), []);
  assert.deepEqual(active('2027-01-01'), [pocket('ikebukuro'), pocket('sendai'), pocket('tennoji')]);
});

test('existing start and end boundaries are inclusive; other venues are unchanged', () => {
  assert.deepEqual(active('2026-12-17'), ['chiikawa-sushi-chitose-2026', ...addedVenues]);
  assert.deepEqual(active('2026-12-18'), ['chiikawa-sushi-chitose-2026', pocket('ikebukuro'), ...addedVenues]);
  assert.deepEqual(active('2026-12-19'), ['chiikawa-sushi-chitose-2026', pocket('ikebukuro'), ...addedVenues]);
  assert.deepEqual(active('2026-12-20'), [pocket('ikebukuro')]);
  assert.ok(active('2027-01-10').includes(pocket('ikebukuro')));
  assert.ok(!active('2027-01-11').includes(pocket('ikebukuro')));
  assert.deepEqual(active('2027-01-15'), ['chiikawa-pocket5-nagoya-2027']);
  assert.deepEqual(active('2027-01-28'), ['chiikawa-pocket5-hakata-2027']);
});

test('the Worker only looks up subscriptions for eligible venues at 18:50 and 18:55 JST', async (t) => {
  const checks = [
    ['2026-12-17T18:50:00+09:00', ['chiikawa-sushi-chitose-2026', ...addedVenues]],
    ['2026-12-30T18:50:00+09:00', [pocket('ikebukuro'), pocket('sendai')]],
    ['2026-12-31T18:55:00+09:00', []],
    ['2027-01-01T18:50:00+09:00', [pocket('ikebukuro'), pocket('sendai'), pocket('tennoji')]],
    ['2027-01-01T18:55:00+09:00', [pocket('ikebukuro'), pocket('sendai'), pocket('tennoji')]],
    ['2027-01-01T18:56:00+09:00', []],
  ];
  for (const [timestamp, expected] of checks) {
    const scheduledTime = Date.parse(timestamp);
    const queried = [];
    const originalNow = t.mock.method(Date, 'now', () => scheduledTime);
    try {
      const env = { DB: { prepare(sql) {
        if (sql.includes('AS all_subscribed')) {
          return { bind() { return { async first() { return null; } }; } };
        }
        assert.match(sql, /SELECT id, endpoint, p256dh, auth, json_group_object/);
        return { bind(scopes) {
          queried.push(...JSON.parse(scopes));
          return { async all() { return { results: [] }; } };
        } };
      } } };
      let pending;
      worker.scheduled({ cron: '* * * * *', scheduledTime }, env, {
        waitUntil(promise) { pending = promise; },
      });
      assert.ok(pending);
      await pending;
      assert.deepEqual(queried, expected, timestamp);
    } finally {
      originalNow.mock.restore();
    }
  }
});

test('admission labels distinguish the reader day from the reception tab and retain ranges', () => {
  assert.equal(admissionLabel('2026-12-31', undefined, '2026-12-31', '2026-12-31'), '今日（12/31）の入場分');
  assert.equal(admissionLabel('2027-01-01', undefined, '2026-12-31', '2027-01-01'), '明日（1/1）の入場分');
  assert.equal(admissionLabel('2027-01-02', undefined, '2026-12-31', '2027-01-01'), '受付翌日（1/2）の入場分');
  assert.equal(admissionLabel('2027-01-01', undefined, undefined, '2027-01-01'), '受付当日（1/1）の入場分');
  assert.equal(admissionLabel('2026-12-31', '2027-01-02', '2026-12-31'), '12/31〜1/2の入場分');
  assert.match(admissionLabel(undefined, undefined, '2026-12-31'), /公式案内/);
  assert.match(admissionLabel('2027-02-30', undefined, '2027-02-28'), /公式案内/);
});

test('push copy uses the JST day of the notification including a midnight reception', () => {
  const now = Date.parse('2026-12-31T23:50:00+09:00');
  const row = { id: 'venue', title: '第一会場', description: '先着', day: '2027-01-01', at: '00:00', visit: '2027-01-01' };
  const jobs = dueTicketJobs(now, [row]);
  const single = ticketPushMessage(jobs, 10, now);
  assert.equal(single.title, '明日（1/1）の入場分｜00:00受付・あと10分');
  assert.match(single.body, /第一会場/);
  const mixed = dueTicketJobs(now, [row, { ...row, id: 'other', title: '第二会場', visit: '2027-01-03' }]);
  const message = ticketPushMessage(mixed, 10, now);
  assert.match(message.body, /明日（1\/1）の入場分 第一会場、1\/3の入場分 第二会場/);
  assert.equal(message.url, '/tickets/');
});
