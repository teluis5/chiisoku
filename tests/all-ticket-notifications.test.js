import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker, { dueTicketJobs } from '../src/server/push-worker.js';

const schedule = Date.parse('2026-12-18T18:50:00+09:00');
const existingEvent = 'chiikawa-sushi-chitose-2026';
const advanceScope = 'a'.repeat(32) + '/advance';
const sameDayScope = 'b'.repeat(32) + '/2026-12-18';
const otherDayScope = 'b'.repeat(32) + '/2026-12-19';
const groups = [
  { id: 'a'.repeat(32), venue: '会場A', prefecture: '東京都', series: 'シリーズ1' },
  { id: 'b'.repeat(32), venue: '会場A', prefecture: '東京都', series: 'シリーズ2' },
];
const published = [
  { id: existingEvent, title: '千歳', day: '2026-12-18', at: '19:00', description: 'LINE整理券', advance: true, scope: advanceScope },
  { id: 'new-popup', title: '新しい会場', day: '2026-12-18', at: '19:00', description: 'LINE整理券', advance: true, scope: advanceScope },
  { id: 'unknown-time', title: '時刻要確認', day: '2026-12-18', at: '', description: 'LINE整理券' },
];

function environment(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('../src/server/ticket-reminders.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../workers/push/migrations/0004_ticket_notification_preferences.sql', import.meta.url), 'utf8'));
  db.exec(readFileSync(new URL('../workers/push/migrations/0005_ticket_watch_choice.sql', import.meta.url), 'utf8'));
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
    return Response.json({ version: 2, groups, receptions: published });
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

test('group opt-out overrides automatic and individual delivery; a same-day opt-in stays on its selected date', async t => {
  const { db, env } = environment(t);
  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  env.VAPID_PUBLIC = Buffer.from(await crypto.subtle.exportKey('raw', keyPair.publicKey)).toString('base64url');
  env.VAPID_PRIVATE = (await crypto.subtle.exportKey('jwk', keyPair.privateKey)).d;
  const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/preference-local-test',
    keys: { p256dh: env.VAPID_PUBLIC, auth: Buffer.alloc(16, 1).toString('base64url') },
  };
  const token = crypto.randomUUID();
  const next = Date.parse('2026-12-19T18:50:00+09:00');
  const hold = Date.parse('2026-12-18T18:40:00+09:00');
  let now = hold;
  t.mock.method(Date, 'now', () => now);
  const otherSeriesAdvance = 'b'.repeat(32) + '/advance';
  const slots = [...published,
    { ...published[1], id: 'other-series', scope: otherSeriesAdvance },
    { ...published[1], id: 'same-day', advance: false, scope: sameDayScope },
    { ...published[1], id: 'same-day', day: '2026-12-19', advance: false, scope: otherDayScope },
    { ...published[1], id: 'new-popup-next-day', day: '2026-12-19' },
  ];
  let feedOnline = true;
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    if (url === subscription.endpoint) return new Response(null, { status: 201 });
    assert.equal(url, 'https://chiisoku.com/ticket-notification-schedule.json');
    return feedOnline ? Response.json({ version: 2, groups, receptions: slots }) : new Response(null, { status: 503 });
  });
  function preference(payload, useToken = token) {
    return worker.fetch(new Request('https://notify.chiisoku.com/ticket-preferences', {
      method: 'POST', headers: { Origin: 'https://chiisoku.com', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, subscription, token: useToken }),
    }), env);
  }
  function set(scope, enabled) { return preference({ action: 'set', scope, enabled }); }
  function tick(scheduledTime) {
    let promise;
    worker.scheduled({ cron: '* * * * *', scheduledTime }, env, { waitUntil(result) { promise = result; } });
    return promise;
  }
  assert.equal((await worker.fetch(request(existingEvent, subscription, token), env)).status, 200);
  assert.equal((await worker.fetch(request('*', subscription, token), env)).status, 200);
  assert.equal((await set(sameDayScope, true)).status, 200);
  now = schedule + 1000;
  assert.equal((await set(advanceScope, false)).status, 200);
  assert.equal((await preference({ action: 'list' }, crypto.randomUUID())).status, 409);
  const settings = await (await preference({ action: 'list' })).json();
  assert.deepEqual(settings.preferences, { [advanceScope]: false, [sameDayScope]: true });
  assert.equal(settings.savedGroups[0].id, groups[0].id);

  await tick(schedule);
  now = next;
  await tick(next);
  const claimed = () => db.prepare('SELECT job_id FROM ticket_deliveries_v2 ORDER BY job_id').all().map(row => row.job_id);
  assert.deepEqual(claimed(), ['other-series:2026-12-18:19:00:10', 'same-day:2026-12-18:19:00:10']);
  assert.equal(fetch.mock.calls.filter(call => call.arguments[0] === subscription.endpoint).length, 1);
  assert.equal((await set(sameDayScope, true)).status, 410);

  assert.equal((await set(advanceScope, true)).status, 200);
  now += 5 * 60000;
  await tick(now);
  assert.deepEqual(claimed(), [
    'new-popup-next-day:2026-12-19:19:00:5', 'other-series:2026-12-18:19:00:10', 'same-day:2026-12-18:19:00:10',
  ]);
  feedOnline = false;
  assert.equal((await set(advanceScope, false)).status, 200);
  assert.equal((await set(otherDayScope, true)).status, 503);
});

test('individual ticket watches can wait for a published time, send once per lead time and be removed', async t => {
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
  const id = 'pending-ticket';
  const scope = 'event/' + id;
  const ticket = { id, title: '受付時刻未発表の整理券', end: '2026-12-18' };
  const feed = { version: 2, groups, receptions: [], tickets: [ticket], individualReceptions: [] };
  let now = schedule - 60_000;
  t.mock.method(Date, 'now', () => now);
  const sends = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://chiisoku.com/ticket-notification-schedule.json') return Response.json(feed);
    sends.push(url);
    return new Response(null, { status: 201 });
  });
  const prefs = (payload, deviceToken = token) => worker.fetch(new Request('https://notify.chiisoku.com/ticket-preferences', {
    method: 'POST', headers: { Origin: 'https://chiisoku.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, subscription, token: deviceToken }),
  }), env);
  const set = (enabled, selected = scope) => prefs({ action: 'set', scope: selected, enabled });
  async function tick() {
    let promise;
    worker.scheduled({ cron: '* * * * *', scheduledTime: now }, env, { waitUntil(p) { promise = p; } });
    await promise;
  }
  assert.equal((await set(true, 'event/missing')).status, 404);
  assert.equal((await set(true)).status, 200);
  assert.equal((await prefs({ action: 'set', scope, enabled: false }, crypto.randomUUID())).status, 409);
  const settings = await (await prefs({ action: 'list' })).json();
  assert.deepEqual(settings.savedTickets, [{ scope, label: ticket.title }]);
  await tick();
  assert.deepEqual(sends, []);
  const globalOnly = { ...subscription, endpoint: subscription.endpoint + '-global' };
  assert.equal((await worker.fetch(request('*', globalOnly, crypto.randomUUID()), env)).status, 200);
  const row = { id, title: ticket.title, day: '2026-12-18', at: '19:00', description: '当日整理券' };
  feed.individualReceptions.push(row, { ...row });
  now = schedule;
  await tick();
  await tick();
  assert.deepEqual(sends, [subscription.endpoint]);
  // Both opt-ins on one device must share the five-minute delivery.
  assert.equal((await worker.fetch(request('*', subscription, token), env)).status, 200);
  feed.receptions.push({ ...row, advance: true, scope: advanceScope });
  now += 5 * 60_000;
  await tick();
  await tick();
  assert.equal(sends.filter(url => url === subscription.endpoint).length, 2);
  assert.equal(sends.filter(url => url === globalOnly.endpoint).length, 1);
  // A venue can publish new dates under the same ticket ID after the first schedule ends.
  now = Date.parse('2026-12-19T18:50:00+09:00');
  assert.equal((await set(true)).status, 410);
  ticket.end = '2026-12-20';
  feed.individualReceptions.push({ ...row, day: '2026-12-19' });
  await tick();
  assert.equal(sends.filter(url => url === subscription.endpoint).length, 3);
  assert.equal(sends.filter(url => url === globalOnly.endpoint).length, 1);
  assert.equal(db.prepare('SELECT expires_at FROM ticket_notification_preferences WHERE scope=?').get(scope).expires_at, null);
  assert.equal((await set(false)).status, 200);
  assert.equal(db.prepare('SELECT count(*) AS n FROM ticket_notification_preferences WHERE scope=?').get(scope).n, 0);
  now = Date.parse('2026-12-22T00:00:00+09:00');
  assert.equal((await set(true)).status, 410);
});

test('an unrelated ticket watch preserves legacy timed deliveries when the feed omits them or is unavailable', async t => {
  const { db, env } = environment(t);
  const keyPair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', keyPair.publicKey)).toString('base64url');
  env.VAPID_PUBLIC = publicKey;
  env.VAPID_PRIVATE = (await crypto.subtle.exportKey('jwk', keyPair.privateKey)).d;
  const subscription = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/local-test',
    keys: { p256dh: publicKey, auth: Buffer.alloc(16, 1).toString('base64url') },
  };
  let now = schedule - 60_000;
  t.mock.method(Date, 'now', () => now);
  const token = crypto.randomUUID();
  assert.equal((await worker.fetch(request(existingEvent, subscription, token), env)).status, 200);
  const watched = { ...subscription, endpoint: subscription.endpoint + '-watched' };
  let online = true;
  const sent = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://chiisoku.com/ticket-notification-schedule.json') {
      return online ? Response.json({ version: 2, groups: [], receptions: [], individualReceptions: [],
        tickets: [{ id: 'unrelated', title: '別会場', end: '2026-12-20' }] }) : new Response(null, { status: 503 });
    }
    sent.push(url);
    return new Response(null, { status: 201 });
  });
  const res = await worker.fetch(new Request('https://notify.chiisoku.com/ticket-preferences', {
    method: 'POST', headers: { Origin: 'https://chiisoku.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'set', scope: 'event/unrelated', enabled: true, subscription: watched, token }),
  }), env);
  assert.equal(res.status, 200);
  for (now of [schedule, schedule + 5 * 60_000]) {
    online = now === schedule;
    let done;
    worker.scheduled({ cron: '* * * * *', scheduledTime: now }, env, { waitUntil(p) { done = p; } });
    await done;
  }
  assert.deepEqual(sent, [subscription.endpoint, subscription.endpoint]);
  assert.equal(db.prepare('SELECT count(*) AS n FROM ticket_deliveries_v2').get().n, 2);
});

test('one dated choice follows the application for previous-day receptions and only its selected same-day slots', async t => {
  const { db, env } = environment(t);
  const keys = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  env.VAPID_PUBLIC = Buffer.from(await crypto.subtle.exportKey('raw', keys.publicKey)).toString('base64url');
  env.VAPID_PRIVATE = (await crypto.subtle.exportKey('jwk', keys.privateKey)).d;
  const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/dated-local', keys: { p256dh: env.VAPID_PUBLIC, auth: 'a'.repeat(22) } };
  const token = crypto.randomUUID();
  const a = 'a'.repeat(32), b = 'b'.repeat(32);
  const id = 'dated-venue', scope = 'event/' + id;
  const period = (start, end, key) => ({ start, end, key });
  const ticket = { id, title: '会場', start: '2026-12-23', end: '2026-12-30', excluded: [], links: [
    period('2026-12-23', '2026-12-26', a), period('2026-12-27', '2026-12-27', b), period('2026-12-28', '2026-12-30', a),
  ] };
  const row = (day, at, visit) => ({ id, title: '会場', description: '受付', day, at, visit });
  const feed = { version: 2, datedWatches: true, groups: [], receptions: [], tickets: [ticket], individualReceptions: [
    row('2026-12-24', '19:00', '2026-12-25'), row('2026-12-25', '10:00', '2026-12-25'),
    row('2026-12-25', '19:00', '2026-12-26'), row('2026-12-26', '10:00', '2026-12-26'),
    row('2026-12-26', '19:00', '2026-12-27'), row('2026-12-27', '19:00', '2026-12-28'),
    row('2026-12-28', '19:00', '2026-12-29'),
  ] };
  let now = Date.parse('2026-12-23T12:00+09:00');
  t.mock.method(Date, 'now', () => now);
  const sent = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === 'https://chiisoku.com/ticket-notification-schedule.json') return Response.json(feed);
    assert.equal(url, subscription.endpoint);
    sent.push(now);
    return new Response(null, { status: 201 });
  });
  const set = (choice, enabled = true) => worker.fetch(new Request('https://notify.chiisoku.com/ticket-preferences', {
    method: 'POST', headers: { Origin: 'https://chiisoku.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'set', scope, enabled, choice, token, subscription }),
  }), env);
  const choice = '2026-12-25/' + a;
  ticket.links[0].key = '';
  assert.equal((await set('2026-12-25/-')).status, 200);
  assert.equal(db.prepare('SELECT expires_at FROM ticket_notification_preferences').get().expires_at, Date.parse('2026-12-26T00:00:00+09:00'));
  ticket.links[0].key = a;
  assert.equal((await set(undefined)).status, 422);
  assert.equal((await set('2026-12-25/' + b)).status, 412);
  assert.equal((await set(choice)).status, 200);
  async function tick(stamp) {
    now = Date.parse(stamp + '+09:00');
    let pending;
    worker.scheduled({ cron: '* * * * *', scheduledTime: now }, env, { waitUntil(p) { pending = p; } });
    await pending;
  }
  // Ambiguous destinations pause recurring delivery; a confirmed change on the chosen
  // admission date permanently ends it even when that admission date is still ahead.
  ticket.links[0].key = '';
  await tick('2026-12-23T12:01');
  assert.equal(db.prepare('SELECT watch_choice FROM ticket_notification_preferences').get().watch_choice, choice);
  ticket.links[0].key = b;
  await tick('2026-12-23T12:02');
  assert.equal(db.prepare('SELECT watch_choice FROM ticket_notification_preferences').get().watch_choice, '2026-12-25/ended');
  ticket.links[0].key = a;
  assert.equal((await set(choice)).status, 200);
  for (const stamp of ['2026-12-24T18:50', '2026-12-24T18:55', '2026-12-25T09:50', '2026-12-25T18:50']) await tick(stamp);
  assert.equal(sent.length, 4);
  // Public LINE data rolls forward. The old date disappearing is not a destination change.
  ticket.links[0].start = '2026-12-26';
  await tick('2026-12-26T09:50');
  await tick('2026-12-26T18:50');
  await tick('2026-12-27T18:50');
  ticket.links = [ticket.links[2]];
  await tick('2026-12-28T18:50');
  assert.equal(sent.length, 4);
  assert.equal(db.prepare('SELECT watch_choice FROM ticket_notification_preferences').get().watch_choice, '2026-12-25/ended');
  assert.equal((await set('2026-12-29/' + a)).status, 200);
  await tick('2026-12-28T18:55');
  assert.equal(sent.length, 5);
  assert.equal((await set(undefined, false)).status, 200);
  assert.equal(db.prepare('SELECT count(*) AS n FROM ticket_notification_preferences').get().n, 0);
});
