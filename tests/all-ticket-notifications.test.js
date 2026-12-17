import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker, { dueTicketJobs } from '../src/server/push-worker.js';

const schedule = Date.parse('2026-12-18T18:50:00+09:00');
const existingEvent = 'chiikawa-sushi-chitose-2026';
const published = [
  { id: existingEvent, title: '千歳', day: '2026-12-18', at: '19:00', description: 'LINE整理券' },
  { id: 'new-popup', title: '新しい会場', day: '2026-12-18', at: '19:00', description: 'LINE整理券' },
  { id: 'unknown-time', title: '時刻要確認', day: '2026-12-18', at: '', description: 'LINE整理券' },
];

function environment(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../src/server/ticket-reminders.sql', import.meta.url), 'utf8'));
  return { db, env: { DB: { prepare(query) {
    const stmt = db.prepare(query);
    return { bind(...args) {
      return {
        first: async () => stmt.get(...args),
        all: async () => ({ results: stmt.all(...args) }),
        run: async () => ({ meta: { changes: stmt.run(...args).changes } }),
      };
    } };
  } } } };
}

function request(scope, subscription, token, action = 'subscribe') {
  return new Request('https://notify.chiisoku.com/ticket-' + action, {
    method: 'POST', headers: { Origin: 'https://chiisoku.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventId: scope, subscription, token }),
  });
}

test('all-venue registration is a separate opt-in and can be stopped independently', async t => {
  const { db, env } = environment(t);
  const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/local-test',
    keys: { p256dh: 'a'.repeat(87), auth: 'b'.repeat(22) },
  };
  const token = crypto.randomUUID();
  const caps = await worker.fetch(new Request('https://notify.chiisoku.com/ticket-capabilities'), env);
  assert.equal((await caps.json()).allEvents, true);
  assert.equal((await worker.fetch(request('invented-event', subscription, token), env)).status, 400);
  assert.equal((await worker.fetch(request(existingEvent, subscription, token), env)).status, 200);
  assert.equal((await worker.fetch(request('*', subscription, token), env)).status, 200);
  assert.equal((await worker.fetch(request('*', subscription, token), env)).status, 200);
  assert.equal((await worker.fetch(request('*', subscription, crypto.randomUUID()), env)).status, 409);
  assert.equal((await worker.fetch(request('*', subscription, crypto.randomUUID(), 'unsubscribe'), env)).status, 409);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM ticket_reminders_v2 WHERE event_id = '*'").get().n, 1);
  assert.equal((await worker.fetch(request('*', subscription, token, 'unsubscribe'), env)).status, 200);
  assert.deepEqual(db.prepare('SELECT event_id FROM ticket_reminders_v2').all().map(row => row.event_id), [existingEvent]);
});

test('published receptions add to the automatic scope and share the existing delivery key', () => {
  const jobs = dueTicketJobs(schedule, [...published, published[1]]);
  const same = jobs.find(job => job.id === existingEvent);
  assert.equal(same.job, existingEvent + ':2026-12-18:10');
  assert.equal(same.individual, existingEvent);
  assert.equal(same.all, '*');
  const newJobs = jobs.filter(job => job.id === 'new-popup');
  assert.equal(newJobs.length, 1);
  assert.equal(newJobs[0].all, '*');
  assert.equal(newJobs[0].individual, null);
  assert.equal(jobs.some(job => job.id === 'unknown-time'), false);
  const five = dueTicketJobs(schedule + 5 * 60000, published).find(job => job.id === 'new-popup');
  assert.notEqual(five.job, newJobs[0].job);
  assert.equal(five.remaining, 5);

  const late = Date.parse('2026-12-18T23:50:00+09:00');
  const tomorrow = { ...published[1], day: '2026-12-19', at: '00:00' };
  assert.equal(dueTicketJobs(late, [tomorrow]).find(job => job.id === tomorrow.id).remaining, 10);
});

test('cron combines simultaneous receptions and includes newly published events without duplicates', async t => {
  const { db, env } = environment(t);
  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', keyPair.publicKey)).toString('base64url');
  env.VAPID_PUBLIC = publicKey;
  env.VAPID_PRIVATE = (await crypto.subtle.exportKey('jwk', keyPair.privateKey)).d;
  const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/local-test',
    keys: { p256dh: publicKey, auth: Buffer.alloc(16, 1).toString('base64url') },
  };
  const token = crypto.randomUUID();
  t.mock.method(Date, 'now', () => schedule - 60000);
  assert.equal((await worker.fetch(request(existingEvent, subscription, token), env)).status, 200);
  assert.equal((await worker.fetch(request('*', subscription, token), env)).status, 200);
  const devices = new Set([subscription.endpoint]);
  const individual = { ...subscription, endpoint: subscription.endpoint + '-individual' };
  devices.add(individual.endpoint);
  assert.equal((await worker.fetch(request(existingEvent, individual, crypto.randomUUID()), env)).status, 200);
  for (let index = 0; index < 24; index++) {
    const other = { ...subscription, endpoint: subscription.endpoint + '-' + index };
    devices.add(other.endpoint);
    assert.equal((await worker.fetch(request('*', other, crypto.randomUUID()), env)).status, 200);
  }
  t.mock.method(Date, 'now', () => schedule);
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    if (devices.has(url)) return new Response(null, { status: 201 });
    assert.equal(url, 'https://chiisoku.com/ticket-notification-schedule.json');
    return Response.json({ receptions: published });
  });
  async function tick() {
    let promise;
    worker.scheduled({ cron: '* * * * *', scheduledTime: schedule }, env, { waitUntil(result) { promise = result; } });
    await promise;
  }
  await tick();
  await tick();
  const pushes = fetch.mock.calls.map(call => call.arguments[0]).filter(url => devices.has(url));
  assert.equal(pushes.length, devices.size);
  assert.deepEqual(new Set(pushes), devices);
  const claimed = db.prepare('SELECT job_id, COUNT(*) AS n FROM ticket_deliveries_v2 GROUP BY job_id ORDER BY job_id').all();
  assert.deepEqual(claimed.map(({ job_id, n }) => [job_id, n]),
    [[existingEvent + ':2026-12-18:10', 26], ['new-popup:2026-12-18:19:00:10', 25]]);
});
