import { matchesWatchChoice, watchChoice } from '../data/ticket-watch-choice.js';
import ticketEvents from '../data/ticket-reminders.json' with { type: 'json' };
import { admissionLabel, isTicketReminderDay, nextCalendarDate } from '../data/ticket-reminder-dates.js';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { deliverWatches, lifePreferences } from './life-watches.js';

const ORIGIN = 'https://chiisoku.com';
const ALL_TICKET_EVENTS = '*';
const EVENT_WATCH = /^event\/[a-z0-9][a-z0-9-]{0,100}$/;
const PREFERENCE_SCOPE = /^[0-9a-f]{32}\/(?:advance|\d{4}-\d{2}-\d{2})$/;
const ALLOWED_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/i;
const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'Vary': 'Origin' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), x => x.toString(16).padStart(2, '0')).join('');

async function marketHealth(env) {
  const { results } = await env.DB.prepare("SELECT key, value FROM state WHERE key IN ('official-market-last-success', 'official-market-last-error', 'official-market-local-source')").all();
  const byKey = new Map(results.map(({ key, value }) => [key, value]));
  const lastCheckedAt = Number(byKey.get('official-market-last-success')) || null;
  const status = byKey.get('official-market-local-source') !== '1' && byKey.has('official-market-last-error') ? 'unavailable'
    : !lastCheckedAt ? 'pending' : Date.now() - lastCheckedAt > 15 * 60 * 60_000 ? 'stale' : 'ready';
  return { lastCheckedAt, status };
}

async function fetchHandler(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (url.pathname === '/ticket-capabilities' && request.method === 'GET') {
    return json({ events: ticketEvents.map(event => event.id), allEvents: true, preferences: true, eventWatches: true, datedWatches: true });
  }
  if (url.pathname === '/key' && request.method === 'GET') return json({ key: env.VAPID_PUBLIC });
  if (url.pathname === '/life-capabilities' && request.method === 'GET') {
    await env.DB.prepare('SELECT 1 FROM life_devices,life_topics,life_deliveries LIMIT 0').all();
    return json({ version: 1, topics: ['item', 'store', 'character'] });
  }
  if (url.pathname === '/market-source' && request.method === 'GET') return json({ localSnapshotSync: 1 });
  if (url.pathname === '/market-events' && request.method === 'GET') {
    const [{ results }, health] = await Promise.all([
      env.DB.prepare('SELECT id, title, event_type, checked_at, product_url FROM official_market_events ORDER BY checked_at DESC LIMIT 100').all(),
      marketHealth(env),
    ]);
    // Changes alone omit the initial listing. Read only public products from the same snapshot.
    if (url.searchParams.get('listings') === '1' && health.lastCheckedAt) {
      const { results: listings } = await env.DB.prepare(`
        SELECT p.title, p.product_url, p.preorder, p.order_status, changes.restocked_at
        FROM official_market_products p
        LEFT JOIN (
          SELECT handle, MAX(checked_at) AS restocked_at FROM official_market_events
          WHERE event_type = 'stock' AND checked_at <= ?1 GROUP BY handle
        ) changes ON changes.handle = p.handle AND p.preorder = 0
        WHERE p.available = 1 AND p.checked_at = ?1
        ORDER BY changes.restocked_at DESC, p.rowid DESC LIMIT 1001
      `).bind(health.lastCheckedAt).all();
      return json({ events: results, ...health, listings: listings.slice(0, 1000), truncated: listings.length > 1000 });
    }
    return json({ events: results, ...health });
  }
  if (request.method !== 'POST' || !['/subscribe', '/unsubscribe', '/ticket-subscribe', '/ticket-unsubscribe', '/ticket-test', '/ticket-preferences', '/test', '/market-subscribe', '/market-unsubscribe', '/life-watch'].includes(url.pathname)) return json({ error: 'Not found' }, 404);
  if (request.headers.get('Origin') !== ORIGIN) return json({ error: 'Forbidden' }, 403);
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ error: 'Invalid content type' }, 415);
  if (Number(request.headers.get('content-length') || 0) > 8192) return json({ error: 'Too large' }, 413);
  if (!request.body) return json({ error: 'Missing body' }, 400);
  const reader = request.body.getReader();
  const chunks = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 8192) { await reader.cancel(); return json({ error: 'Too large' }, 413); } chunks.push(value); }
  const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  const text = new TextDecoder().decode(bytes);
  let payload; try { payload = JSON.parse(text); } catch { return json({ error: 'Invalid JSON' }, 400); }
  const { subscription, token } = payload || {};
  if (typeof token !== 'string' || !/^[0-9a-f-]{36}$/.test(token) || typeof subscription?.endpoint !== 'string' || subscription.endpoint.length > 2048) return json({ error: 'Invalid subscription' }, 400);
  let endpoint; try { endpoint = new URL(subscription.endpoint); } catch { return json({ error: 'Invalid endpoint' }, 400); }
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.port || !ALLOWED_HOSTS.test(endpoint.hostname)) return json({ error: 'Unsupported endpoint' }, 400);
  const id = await digest(subscription.endpoint), tokenHash = await digest(token);
  if (url.pathname === '/ticket-preferences') return ticketPreferences(env, payload, subscription, id, tokenHash);
  if (url.pathname === '/life-watch') return lifePreferences(env, payload, id, tokenHash, json);
  if (url.pathname === '/test') {
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
    const now = Date.now();
    const throttle = await env.DB.prepare('INSERT INTO ticket_test_limits (id, last_sent) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET last_sent = excluded.last_sent WHERE last_sent <= ?').bind(id, now, now - 60000).run();
    if (!throttle.meta.changes) return json({ error: 'Please wait before trying again' }, 429);
    try {
      const push = await buildPushPayload({ data: JSON.stringify({ title: '通知のテスト', body: 'ちいそくからの通知が届いています。', url: '/notifications/' }), options: { ttl: 300 } }, subscription, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
      const result = await fetch(subscription.endpoint, push);
      if (!result.ok) return json({ error: 'Push service rejected request' }, 502);
      return json({ ok: true });
    } catch { return json({ error: 'Push request failed' }, 502); }
  }
  const ticketEvent = ticketEvents.find(event => event.id === payload.eventId);
  const allTickets = payload.eventId === ALL_TICKET_EVENTS
    && (url.pathname === '/ticket-subscribe' || url.pathname === '/ticket-unsubscribe');
  if (url.pathname.startsWith('/ticket-') && !ticketEvent && !allTickets) return json({ error: 'Invalid event' }, 400);
  const ticketScope = allTickets ? ALL_TICKET_EVENTS : ticketEvent?.id;
  if (url.pathname === '/ticket-test') {
    const sub = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM ticket_reminders_v2 WHERE event_id = ? AND id = ? AND token_hash = ?').bind(ticketEvent.id, id, tokenHash).first();
    if (!sub) return json({ error: 'Notification not registered' }, 404);
    const now = Date.now();
    const throttle = await env.DB.prepare('INSERT INTO ticket_test_limits (id, last_sent) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET last_sent = excluded.last_sent WHERE last_sent <= ?').bind(id, now, now - 60000).run();
    if (!throttle.meta.changes) return json({ error: 'Please wait before trying again' }, 429);
    try {
      const push = await buildPushPayload({ data: JSON.stringify({ title: '通知のテスト', body: `${ticketEvent.title}の整理券通知テストです。`, url: `/tickets/#event=${ticketEvent.id}` }), options: { ttl: 300 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
      const result = await fetch(sub.endpoint, push);
      if (!result.ok) return json({ error: 'Push service rejected request' }, 502);
      return json({ ok: true });
    } catch { return json({ error: 'Push request failed' }, 502); }
  }
  if (url.pathname === '/ticket-unsubscribe') {
    const removed = await env.DB.prepare('DELETE FROM ticket_reminders_v2 WHERE event_id = ? AND id = ? AND token_hash = ?')
      .bind(ticketScope, id, tokenHash).run();
    if (allTickets && !removed.meta.changes && await env.DB.prepare('SELECT 1 FROM ticket_reminders_v2 WHERE event_id = ? AND id = ?')
      .bind(ticketScope, id).first()) return json({ error: 'Subscription token mismatch' }, 409);
    return json({ ok: true });
  }
  if (url.pathname === '/ticket-subscribe') {
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
    const saved = await env.DB.prepare(`
      INSERT INTO ticket_reminders_v2 (event_id, id, endpoint, p256dh, auth, token_hash, created)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(event_id, id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth,
        token_hash=excluded.token_hash,
        created=CASE WHEN ticket_reminders_v2.token_hash=excluded.token_hash
          THEN ticket_reminders_v2.created ELSE excluded.created END
      WHERE ticket_reminders_v2.event_id != ? OR ticket_reminders_v2.token_hash=excluded.token_hash
    `).bind(ticketScope, id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now(), ALL_TICKET_EVENTS).run();
    if (!saved.meta.changes) return json({ error: 'Subscription token mismatch' }, 409);
    return json({ ok: true });
  }
  if (url.pathname === '/market-unsubscribe') {
    await env.DB.prepare('DELETE FROM official_market_subscriptions WHERE id = ? AND token_hash = ?').bind(id, tokenHash).run();
    return json({ ok: true });
  }
  if (url.pathname === '/market-subscribe') {
    if ((await marketHealth(env)).status !== 'ready') return json({ error: 'Monitoring unavailable' }, 503);
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
    const saved = await env.DB.prepare('INSERT INTO official_market_subscriptions (id, endpoint, p256dh, auth, token_hash, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth WHERE official_market_subscriptions.token_hash=excluded.token_hash').bind(id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now()).run();
    if (!saved.meta.changes) return json({ error: 'Subscription token mismatch' }, 409);
    return json({ ok: true });
  }
  if (url.pathname === '/unsubscribe') {
    await env.DB.prepare('DELETE FROM subscriptions WHERE id = ? AND token_hash = ?').bind(id, tokenHash).run();
    return json({ ok: true });
  }
  if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
  await env.DB.prepare('INSERT INTO subscriptions (id, endpoint, p256dh, auth, token_hash, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, token_hash=excluded.token_hash').bind(id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now()).run();
  return json({ ok: true });
}

async function readTicketSchedule() {
  const response = await fetch(ORIGIN + '/ticket-notification-schedule.json', { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Ticket schedule unavailable');
  const data = await response.json();
  if (data?.version !== 2 || !Array.isArray(data.receptions) || !Array.isArray(data.groups)) throw new Error('Invalid ticket schedule');
  return data;
}

async function ticketPreferences(env, payload, subscription, id, tokenHash) {
  const forbidden = await env.DB.prepare('SELECT 1 FROM ticket_notification_preferences WHERE id = ? AND token_hash != ? LIMIT 1')
    .bind(id, tokenHash).first();
  if (forbidden) return json({ error: 'Subscription token mismatch' }, 409);
  if (payload.action === 'list') {
    const { results } = await env.DB.prepare('SELECT scope, enabled, label, watch_choice FROM ticket_notification_preferences WHERE id = ? AND token_hash = ? AND (expires_at IS NULL OR expires_at > ?)')
      .bind(id, tokenHash, Date.now()).all();
    return json({
      preferences: Object.fromEntries(results.map(row => [row.scope, Boolean(row.enabled)])),
      savedTickets: results.filter(row => EVENT_WATCH.test(row.scope) && row.enabled).map(row => ({ scope: row.scope, label: row.label, ...(row.watch_choice ? { choice: row.watch_choice } : {}) })),
      savedGroups: results.filter(row => row.scope.endsWith('/advance')).map(row => ({ id: row.scope.split('/')[0], label: row.label })),
    });
  }
  const watch = typeof payload.scope === 'string' && EVENT_WATCH.test(payload.scope);
  if (payload.action !== 'set' || typeof payload.enabled !== 'boolean' || typeof payload.scope !== 'string' || (!watch && !PREFERENCE_SCOPE.test(payload.scope))) return json({ error: 'Invalid setting' }, 400);
  if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
  const now = Date.now();
  if (watch && !payload.enabled) {
    await env.DB.prepare('DELETE FROM ticket_notification_preferences WHERE scope = ? AND id = ? AND token_hash = ?')
      .bind(payload.scope, id, tokenHash).run();
    return json({ ok: true });
  }
  const endDay = payload.scope.split('/')[1];
  let expires = watch || endDay === 'advance' ? null : Date.parse(endDay + 'T23:59:59.999+09:00') + 1;
  if (expires !== null && (!Number.isFinite(expires) || expires <= now)) return json({ error: 'Setting expired' }, 410);
  const existing = await env.DB.prepare('SELECT label FROM ticket_notification_preferences WHERE scope = ? AND id = ? AND token_hash = ?')
    .bind(payload.scope, id, tokenHash).first();
  let label = existing?.label;
  let choice = null;
  if (watch) {
    try {
      const { tickets, datedWatches } = await readTicketSchedule();
      const ticket = tickets?.find(ticket => ticket.id === endDay);
      if (!ticket || typeof ticket.title !== 'string') return json({ error: 'Unknown ticket' }, 404);
      const end = Date.parse(ticket.end + 'T23:59:59.999+09:00') + 1;
      if (!Number.isFinite(end) || end <= now) return json({ error: 'Ticket ended' }, 410);
      if (datedWatches || payload.choice !== undefined) {
        if (!datedWatches) return json({ error: 'Schedule updating' }, 503);
        if (typeof payload.choice !== 'string' || !/^\d{4}-\d{2}-\d{2}\/(?:-|[a-f0-9]{32})$/.test(payload.choice)) return json({ error: 'Select an admission date' }, 422);
        const visit = payload.choice.slice(0, 10);
        const stamp = Date.parse(visit + 'T00:00:00Z');
        if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== visit || visit < ticket.start || visit > ticket.end
          || Date.parse(visit + 'T23:59:59.999+09:00') <= now || ticket.excluded.some(period => period.start <= visit && visit <= period.end)) return json({ error: 'Date unavailable' }, 410);
        if (watchChoice(visit, ticket.links) !== payload.choice) return json({ error: 'Application changed' }, 412);
        choice = payload.choice;
        if (choice.endsWith('/-')) expires = Date.parse(visit + 'T23:59:59.999+09:00') + 1;
      }
      label = ticket.title.slice(0, 240);
    } catch {
      return json({ error: 'Ticket schedule unavailable' }, 503);
    }
  } else if (!label || (expires !== null && payload.enabled)) {
    try {
      const { receptions, groups } = await readTicketSchedule();
      const group = groups.find(group => group.id === payload.scope.split('/')[0]);
      if (!group || !receptions.some(reception => reception.scope === payload.scope
        && (!payload.enabled || Date.parse(reception.day + 'T' + reception.at + ':00+09:00') - 300_000 > now))) {
        return json({ error: 'No matching reception' }, 404);
      }
      label = (group.venue + '（' + group.prefecture + '） / ' + group.series).slice(0, 240);
    } catch {
      return json({ error: 'Ticket schedule unavailable' }, 503);
    }
  }
  const saved = await env.DB.prepare(`
    INSERT INTO ticket_notification_preferences (scope, id, label, endpoint, p256dh, auth, token_hash, enabled, created, expires_at, watch_choice)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    WHERE NOT EXISTS (SELECT 1 FROM ticket_notification_preferences WHERE id = ? AND token_hash != ?)
    ON CONFLICT(scope, id) DO UPDATE SET enabled=excluded.enabled, created=excluded.created, expires_at=excluded.expires_at, label=excluded.label, watch_choice=excluded.watch_choice,
      p256dh=excluded.p256dh, auth=excluded.auth
    WHERE ticket_notification_preferences.token_hash = excluded.token_hash
  `).bind(payload.scope, id, label, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash,
    Number(payload.enabled), now, expires, choice, id, tokenHash).run();
  return saved.meta.changes ? json({ ok: true }) : json({ error: 'Subscription token mismatch' }, 409);
}

// Remember a confirmed change even after the public calendar rolls past that date.
async function endChangedApplications(env, tickets, now) {
  const today = new Date(now + 9 * 3600000).toISOString().slice(0, 10);
  const periods = tickets.flatMap(ticket => (ticket.links ?? []).filter(link => link.key)
    .map(link => ['event/' + ticket.id, link.start, link.end, link.key]));
  if (!periods.length) return;
  await env.DB.prepare(`
    WITH links AS (
      SELECT value ->> 0 AS scope, value ->> 1 AS first_day, value ->> 2 AS last_day, value ->> 3 AS target FROM json_each(?)
    )
    UPDATE ticket_notification_preferences AS pref
    SET watch_choice = substr(watch_choice, 1, 10) || '/ended',
        expires_at = unixepoch(substr(watch_choice, 1, 10) || 'T15:00:00Z') * 1000
    WHERE scope IN (SELECT scope FROM links) AND length(watch_choice) = 43
      AND EXISTS (
        SELECT 1 FROM links WHERE links.scope = pref.scope AND links.last_day >= substr(pref.watch_choice, 1, 10)
          AND links.first_day <= MAX(substr(pref.watch_choice, 1, 10), ?)
          AND links.target != substr(pref.watch_choice, 12)
      )
  `).bind(JSON.stringify(periods), today).run();
}

async function publishedTicketReceptions(env, scheduledTime) {
  const state = await env.DB.prepare(`
    SELECT EXISTS(SELECT 1 FROM ticket_reminders_v2 WHERE event_id = ? AND created <= ?) AS all_subscribed,
      EXISTS(SELECT 1 FROM ticket_notification_preferences WHERE scope NOT LIKE 'event/%' AND (enabled = 0 OR created <= ?)
        AND (expires_at IS NULL OR expires_at > ?)) AS group_configured,
      EXISTS(SELECT 1 FROM ticket_notification_preferences WHERE scope LIKE 'event/%' AND enabled = 1
        AND created <= ? AND (expires_at IS NULL OR expires_at > ?)) AS individual_watches
  `).bind(ALL_TICKET_EVENTS, scheduledTime, scheduledTime, scheduledTime, scheduledTime, scheduledTime).first();
  const useGroupFeed = Boolean(state?.all_subscribed || state?.group_configured);
  if (!useGroupFeed && !state?.individual_watches) return { receptions: null };
  try {
    const { receptions, individualReceptions = [], tickets = [] } = await readTicketSchedule();
    if (state.individual_watches) await endChangedApplications(env, tickets, scheduledTime);
    const links = new Map(tickets.map(ticket => [ticket.id, ticket.links]));
    const watches = state.individual_watches ? individualReceptions.map(row => ({ ...row, links: links.get(row.id), individualOnly: true })) : [];
    return { receptions: [...(useGroupFeed ? receptions : []), ...watches], preserveLegacy: !useGroupFeed };
  } catch {
    console.error('Published ticket schedule unavailable');
    // Honor group opt-outs when the schedule cannot be read.
    return { receptions: state.group_configured ? [] : null };
  }
}

export function dueTicketJobs(scheduledTime, receptions, preserveLegacy = false) {
  const jobs = [];
  for (const remaining of [10, 5]) {
    const start = new Date(scheduledTime + (9 * 60 + remaining) * 60_000).toISOString();
    const day = start.slice(0, 10);
    const at = start.slice(11, 16);
    const due = new Map();
    for (const event of ticketEvents) {
      const eventTime = [event.hour, event.minute].map(value => String(value).padStart(2, '0')).join(':');
      if (at !== eventTime || !isTicketReminderDay(event.id, day, event.firstReminderDate, event.lastReminderDate)) continue;
      due.set(event.id, { ...event, job: `${event.id}:${day}:${remaining}`, remaining, individual: event.id, all: null,
        admissionRows: [{ visit: nextCalendarDate(day) }] });
    }
    if (receptions === null) {
      jobs.push(...due.values());
      continue;
    }
    const published = preserveLegacy ? new Map(due) : new Map();
    for (const reception of receptions) {
      if (reception?.day !== day || reception.at !== at || typeof reception.id !== 'string'
        || !/^[a-z0-9][a-z0-9-]{0,100}$/.test(reception.id)
        || typeof reception.title !== 'string' || typeof reception.description !== 'string') continue;
      if (reception.individualOnly) {
        const prior = published.get(reception.id);
        if (prior) {
          prior.watch = 'event/' + reception.id;
          (prior.watchRows ??= []).push(reception);
        } else {
          published.set(reception.id, {
            id: reception.id, title: reception.title.slice(0, 120), description: reception.description.slice(0, 120),
            job: `${reception.id}:${day}:${at}:${remaining}`, remaining, individual: null, all: null, scope: null, watch: 'event/' + reception.id, watchRows: [reception],
          });
        }
        continue;
      }
      const existing = due.get(reception.id);
      const scope = typeof reception.scope === 'string' && PREFERENCE_SCOPE.test(reception.scope)
        && reception.scope.endsWith('/' + (reception.advance === true ? 'advance' : day)) ? reception.scope : null;
      const all = reception.advance === true ? ALL_TICKET_EVENTS : null;
      const base = existing ?? {
        id: reception.id, title: reception.title.slice(0, 120), description: reception.description.slice(0, 120),
        job: `${reception.id}:${day}:${at}:${remaining}`, remaining, individual: null,
      };
      const prior = published.get(reception.id);
      const rows = !reception.visit && existing && reception.advance === true ? existing.admissionRows : [reception];
      const admissionRows = prior?.scope === scope ? [...(prior.admissionRows ?? []), ...rows] : rows;
      published.set(reception.id, { ...base, scope, all, admissionRows });
    }
    jobs.push(...published.values());
  }
  return jobs;
}

export function ticketPushMessage(jobs, remaining, scheduledTime) {
  const jst = scheduledTime + 9 * 3600000;
  const today = new Date(jst).toISOString().slice(0, 10);
  const starts = new Date(jst + remaining * 60000).toISOString().slice(11, 16);
  const timing = starts + '受付・あと' + remaining + '分';
  const labels = jobs.map(job => {
    const rows = job.admissionRows?.length ? job.admissionRows : [{}];
    const days = [...new Set(rows.map(row => admissionLabel(row.visit, row.visitEnd, today, undefined)))];
    return days.slice(0, 2).join('・') + (days.length > 2 ? 'ほかの日程' : '');
  });
  const common = labels.every(label => label === labels[0]);
  const first = jobs[0];
  const venues = jobs.slice(0, 3).map((job, index) => common ? job.title : labels[index] + ' ' + job.title);
  return {
    title: common ? labels[0] + '｜' + timing : '整理券 ' + timing,
    body: jobs.length === 1 ? first.title + '：' + first.description
      : venues.join('、') + (jobs.length > 3 ? 'ほか' + (jobs.length - 3) + '会場' : ''),
    url: jobs.length === 1 ? '/tickets/#event=' + first.id + (first.visit ? '&visit=' + first.visit : '') : '/tickets/',
  };
}

async function sendTicketGroup(env, sub, jobs, remaining, scheduledTime) {
  const data = ticketPushMessage(jobs, remaining, scheduledTime);
  try {
    const request = await buildPushPayload({ data: JSON.stringify(data), options: { ttl: 60 } },
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null },
      { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
    const response = await fetch(sub.endpoint, { ...request, signal: AbortSignal.timeout(5000) });
    await response.body?.cancel();
    if (response.status === 404 || response.status === 410) return false;
    if (!response.ok) console.error('Ticket push delivery failed', response.status);
  } catch { console.error('Ticket push delivery failed'); }
  return true;
}

async function deliverTicketJobs(env, jobs, remaining, scheduledTime) {
  const scopes = [...new Set(jobs.flatMap(job => [job.individual, job.all]).filter(Boolean))];
  const preferenceScopes = [...new Set(jobs.flatMap(job => [job.scope, job.watch]).filter(Boolean))];
  if (!scopes.length && !preferenceScopes.length) return;
  let cursor = '';
  const pageSize = 24;
  while (Date.now() < scheduledTime + 60_000) {
    // SQLite returns the credentials from an eligible row with the latest creation time.
    const { results } = await env.DB.prepare(`
      WITH matching AS (
        SELECT id, endpoint, p256dh, auth, event_id AS scope, 1 AS enabled, created
        FROM ticket_reminders_v2
        WHERE event_id IN (SELECT value FROM json_each(?)) AND id > ? AND created <= ?
        UNION ALL
        SELECT id, endpoint, p256dh, auth, scope, COALESCE(watch_choice, enabled) AS enabled, created
        FROM ticket_notification_preferences
        WHERE scope IN (SELECT value FROM json_each(?)) AND id > ? AND (enabled = 0 OR created <= ?)
          AND (expires_at IS NULL OR expires_at > ?)
      )
      SELECT id, endpoint, p256dh, auth, json_group_object(scope, enabled) AS scopes, MAX(created) AS latest
      FROM matching GROUP BY id ORDER BY id LIMIT ?
    `).bind(JSON.stringify(scopes), cursor, scheduledTime, JSON.stringify(preferenceScopes),
      cursor, scheduledTime, scheduledTime, pageSize).all();
    if (!results.length) break;
    const recipients = results.map(sub => {
      const enabled = JSON.parse(sub.scopes);
      const selected = jobs.flatMap(job => {
        const choice = enabled[job.watch];
        if (typeof choice === 'string') {
          const rows = job.watchRows?.filter(row => matchesWatchChoice(choice, row, row.links));
          if (rows?.length) {
            const visits = [...new Set(rows.map(row => row.visit === (row.visitEnd ?? row.visit) ? row.visit : choice.slice(0, 10)))];
            return [{ ...job, visit: visits.length === 1 ? visits[0] : undefined,
              admissionRows: visits.map(visit => ({ visit })), description: rows[0].description }];
          }
        }
        const grouped = job.scope && Object.hasOwn(enabled, job.scope) ? enabled[job.scope] === 1
          : enabled[job.all] === 1 || enabled[job.individual] === 1;
        if (choice === 1) return [{ ...job, admissionRows: job.watchRows }];
        return grouped ? [job] : [];
      });
      return { sub, enabled, jobs: selected };
    });
    const candidates = recipients.flatMap(({ sub, jobs }) => jobs.map(job => [job.job, sub.id]));
    const { results: claimed } = await env.DB.prepare(`
      INSERT OR IGNORE INTO ticket_deliveries_v2 (job_id, subscription_id, created)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]'), ? FROM json_each(?)
      RETURNING job_id, subscription_id
    `).bind(scheduledTime, JSON.stringify(candidates)).all();
    const claimedKeys = new Set(claimed.map(row => row.subscription_id + '/' + row.job_id));
    const invalid = [];
    for (let index = 0; index < recipients.length; index += 5) {
      await Promise.all(recipients.slice(index, index + 5).map(async ({ sub, enabled, jobs }) => {
        const pending = jobs.filter(job => claimedKeys.has(sub.id + '/' + job.job));
        if (!pending.length) return;
        // Keep the dedicated notification for individual subscriptions.
        const groups = enabled[ALL_TICKET_EVENTS] === 1 ? [pending] : pending.map(job => [job]);
        for (const group of groups) {
          if (!await sendTicketGroup(env, sub, group, remaining, scheduledTime)) {
            invalid.push(sub.id);
            break;
          }
        }
      }));
    }
    if (invalid.length) {
      const ids = JSON.stringify(invalid);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM ticket_reminders_v2 WHERE id IN (SELECT value FROM json_each(?)) AND created <= ?').bind(ids, scheduledTime),
        env.DB.prepare('DELETE FROM ticket_notification_preferences WHERE id IN (SELECT value FROM json_each(?)) AND created <= ?').bind(ids, scheduledTime),
      ]);
    }
    cursor = results[results.length - 1].id;
    if (results.length < pageSize) break;
  }
}

async function ticketReminders(env, scheduledTime) {
  if (Date.now() >= scheduledTime + 60_000) return;
  const { receptions, preserveLegacy } = await publishedTicketReceptions(env, scheduledTime);
  const jobs = dueTicketJobs(scheduledTime, receptions, preserveLegacy);
  for (const remaining of [10, 5]) {
    await deliverTicketJobs(env, jobs.filter(job => job.remaining === remaining), remaining, scheduledTime);
  }
}

async function scheduledMarket(env) {
  await deliverOfficialMarketEvents(env, Date.now());
  await env.DB.prepare('DELETE FROM official_market_events WHERE checked_at < ?').bind(Date.now() - 7776000000).run();
  await env.DB.prepare('DELETE FROM official_market_deliveries WHERE event_id NOT IN (SELECT id FROM official_market_events)').run();
  await env.DB.prepare('DELETE FROM official_market_delivery_attempts WHERE event_id NOT IN (SELECT id FROM official_market_events)').run();
}
async function scheduledNews(env) {
  const response = await fetch(`${ORIGIN}/feed.json`, { headers: { 'Accept': 'application/json' } });
  if (!response.ok) throw new Error('News feed unavailable');
  const feed = await response.json();
  if (!Array.isArray(feed.news) || !Array.isArray(feed.events)) throw new Error('Invalid feed');
  const now = Date.now();
  const initialized = await env.DB.prepare("SELECT value FROM state WHERE key = 'initialized'").first();
  for (const item of feed.news) {
    if (!/^[a-z0-9-]+$/.test(item.slug) || typeof item.title !== 'string') continue;
    const key = `news:${item.slug}`;
    const seen = await env.DB.prepare('SELECT value FROM state WHERE key = ?').bind(key).first();
    if (!seen) {
      await env.DB.prepare('INSERT OR IGNORE INTO state (key, value) VALUES (?, ?)').bind(key, '1').run();
      if (initialized) await env.DB.prepare('INSERT OR IGNORE INTO jobs (id, title, body, url, created) VALUES (?, ?, ?, ?, ?)').bind(key, '新着ニュース', item.title.slice(0, 120), `/news/${item.slug}/`, now).run();
    }
  }
  if (!initialized) await env.DB.prepare("INSERT OR IGNORE INTO state (key, value) VALUES ('initialized', '1')").run();
  const jst = new Date(now + 9 * 3600 * 1000);
  if (jst.getUTCHours() >= 9) {
    const tomorrow = new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate() + 1)).toISOString().slice(0, 10);
    for (const item of feed.events) {
      if (item.start !== tomorrow || !/^[a-z0-9-]+$/.test(item.id) || typeof item.title !== 'string' || typeof item.url !== 'string' || !item.url.startsWith('/') || item.url.startsWith('//')) continue;
      await env.DB.prepare('INSERT OR IGNORE INTO jobs (id, title, body, url, created) VALUES (?, ?, ?, ?, ?)').bind(`event:${item.id}:${item.start}`, '明日の予定', item.title.slice(0, 120), item.url, now).run();
    }
  }
  // A completed batch must not block later articles for general news
  // subscribers, who are intentionally excluded from the character alerts.
  const { results: jobs } = await env.DB.prepare(
    'SELECT j.* FROM jobs j WHERE j.created > ? AND EXISTS ('
    + 'SELECT 1 FROM subscriptions s WHERE s.created <= j.created AND NOT EXISTS ('
    + 'SELECT 1 FROM deliveries d WHERE d.job_id=j.id AND d.subscription_id=s.id)) '
    + 'ORDER BY j.created ASC,j.id LIMIT 5'
  ).bind(now - 86400000).all();
  let remaining = 20;
  for (const job of jobs) {
    if (remaining <= 0) break;
    const { results } = await env.DB.prepare('SELECT s.* FROM subscriptions s WHERE s.created <= ? AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.job_id = ? AND d.subscription_id = s.id) LIMIT ?').bind(job.created, job.id, remaining).all();
    remaining -= results.length;
    for (const sub of results) {
      try {
        const request = await buildPushPayload({ data: JSON.stringify({ title: job.title, body: job.body, url: job.url }), options: { ttl: 3600 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
        const result = await fetch(sub.endpoint, request);
        if (result.ok || result.status === 404 || result.status === 410) {
          if (result.status === 404 || result.status === 410) await env.DB.prepare('DELETE FROM subscriptions WHERE id = ?').bind(sub.id).run();
          await env.DB.prepare('INSERT OR IGNORE INTO deliveries (job_id, subscription_id) VALUES (?, ?)').bind(job.id, sub.id).run();
        }
      } catch { console.error('Push delivery failed'); }
    }
  }
  await env.DB.prepare('DELETE FROM deliveries WHERE job_id IN (SELECT id FROM jobs WHERE created < ?)').bind(now - 604800000).run();
  await env.DB.prepare('DELETE FROM jobs WHERE created < ?').bind(now - 604800000).run();
  await deliverWatches(env, feed.news, now).catch(() => console.error('Personal notification check failed'));
}

const MARKET_COLLECTIONS = [
  { handle: 'restock', availableFilter: '?filter.v.availability=1' },
  { handle: 'preorder', availableFilter: '?filter.v.availability=1' },
];

async function deliverOfficialMarketEvents(env, now) {
  const deadline = Date.now() + 45000;
  let attempted = 0;
  const localStart = await env.DB.prepare("SELECT value FROM state WHERE key = 'official-market-local-enabled-at'").first();
  const cutoff = Math.max(now - 3600000, Number(localStart?.value) || 0);
  const { results: events } = await env.DB.prepare("SELECT e.* FROM official_market_events e WHERE e.event_type NOT IN ('unlisted', 'listed') AND e.checked_at >= ? AND EXISTS (SELECT 1 FROM official_market_subscriptions s WHERE s.created <= e.checked_at AND NOT EXISTS (SELECT 1 FROM official_market_deliveries d WHERE d.event_id = e.id AND d.subscription_id = s.id) AND NOT EXISTS (SELECT 1 FROM official_market_delivery_attempts a WHERE a.event_id = e.id AND a.subscription_id = s.id AND (a.attempts >= 5 OR a.retry_after > ?))) ORDER BY e.checked_at ASC LIMIT 100").bind(cutoff, now).all();
  for (const event of events) {
    let cursor = '';
    for (;;) {
      if (attempted >= 50 || Date.now() >= deadline) return;
      const batchSize = Math.min(5, 50 - attempted);
      const { results: subscribers } = await env.DB.prepare('SELECT s.* FROM official_market_subscriptions s WHERE s.id > ? AND s.created <= ? AND NOT EXISTS (SELECT 1 FROM official_market_deliveries d WHERE d.event_id = ? AND d.subscription_id = s.id) AND NOT EXISTS (SELECT 1 FROM official_market_delivery_attempts a WHERE a.event_id = ? AND a.subscription_id = s.id AND (a.attempts >= 5 OR a.retry_after > ?)) ORDER BY s.id LIMIT ?').bind(cursor, event.checked_at, event.id, event.id, now, batchSize).all();
      if (!subscribers.length) break;
      await Promise.all(subscribers.map(async sub => {
        const claimTime = Date.now();
        if (claimTime - event.checked_at > 3600000 || claimTime >= deadline) return;
        const claim = await env.DB.prepare("INSERT INTO official_market_delivery_attempts (event_id,subscription_id,attempts,retry_after,last_error) SELECT ?,?,1,?,'in flight' WHERE NOT EXISTS (SELECT 1 FROM official_market_deliveries WHERE event_id=? AND subscription_id=?) ON CONFLICT(event_id,subscription_id) DO UPDATE SET attempts=attempts+1,retry_after=excluded.retry_after,last_error='in flight' WHERE attempts<5 AND retry_after<=? RETURNING attempts")
          .bind(event.id, sub.id, claimTime + 300000, event.id, sub.id, claimTime).first();
        if (!claim) return;
        attempted++;
        try {
          const title = event.event_type === 'made_to_order' ? '公式通販に受注商品表示' : event.event_type === 'preorder' ? '公式通販で予約受付' : event.event_type === 'available' ? '公式通販で販売中を確認' : '公式通販で販売再開';
          const checked = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(event.checked_at);
          const request = await buildPushPayload({ data: JSON.stringify({ title, body: `${event.title.slice(0, 90)}（確認 ${checked}）`, url: '/official-market/' }), options: { ttl: 300 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
          const response = await fetch(sub.endpoint, { ...request, signal: AbortSignal.timeout(8000) });
          if (response.status === 404 || response.status === 410) await env.DB.prepare('DELETE FROM official_market_subscriptions WHERE id = ?').bind(sub.id).run();
          else if (!response.ok) await recordMarketDeliveryFailure(env, event.id, sub.id, claim.attempts, `HTTP ${response.status}`);
          else {
            await env.DB.batch([
              env.DB.prepare('INSERT OR IGNORE INTO official_market_deliveries (event_id, subscription_id, delivered_at) VALUES (?, ?, ?)').bind(event.id, sub.id, Date.now()),
              env.DB.prepare('DELETE FROM official_market_delivery_attempts WHERE event_id = ? AND subscription_id = ?').bind(event.id, sub.id),
            ]);
          }
        } catch { await recordMarketDeliveryFailure(env, event.id, sub.id, claim.attempts, 'request failed'); }
      }));
      cursor = subscribers[subscribers.length - 1].id;
      if (subscribers.length < batchSize) break;
    }
  }
}

async function recordMarketDeliveryFailure(env, eventId, subscriptionId, attempts, reason) {
  const retryAfter = Date.now() + Math.min(60000 * (6 ** (attempts - 1)), 172800000);
  await env.DB.prepare('UPDATE official_market_delivery_attempts SET retry_after=?,last_error=? WHERE event_id=? AND subscription_id=? AND attempts=?').bind(retryAfter, reason, eventId, subscriptionId, attempts).run();
  console.error('Official market push delivery failed', reason, `attempt ${attempts}/5`);
}

export default {
  fetch: fetchHandler,
  scheduled(event, env, ctx) {
    if (event.cron === '* * * * *') {
      ctx.waitUntil(ticketReminders(env, event.scheduledTime));
    } else {
      ctx.waitUntil(scheduledNews(env));
      ctx.waitUntil(scheduledMarket(env));
      if (event.scheduledTime % 86_400_000 === 15 * 3_600_000) {
        ctx.waitUntil(env.DB.prepare('DELETE FROM ticket_notification_preferences WHERE expires_at <= ?')
          .bind(event.scheduledTime).run());
      }
    }
  },
};
