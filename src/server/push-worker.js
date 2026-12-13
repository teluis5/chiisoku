import ticketEvents from '../data/ticket-reminders.json' with { type: 'json' };
import { isTicketReminderDay } from '../data/ticket-reminder-dates.js';
import { buildPushPayload } from '@block65/webcrypto-web-push';

const ORIGIN = 'https://chiisoku.com';
const ALLOWED_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/i;
const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'Vary': 'Origin' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), x => x.toString(16).padStart(2, '0')).join('');

async function fetchHandler(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (url.pathname === '/key' && request.method === 'GET') return json({ key: env.VAPID_PUBLIC });
  if (request.method !== 'POST' || !['/subscribe', '/unsubscribe', '/ticket-subscribe', '/ticket-unsubscribe', '/ticket-test', '/test'].includes(url.pathname)) return json({ error: 'Not found' }, 404);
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
  if (url.pathname.startsWith('/ticket-') && !ticketEvent) return json({ error: 'Invalid event' }, 400);
  if (url.pathname === '/ticket-test') {
    const sub = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM ticket_reminders_v2 WHERE event_id = ? AND id = ? AND token_hash = ?').bind(ticketEvent.id, id, tokenHash).first();
    if (!sub) return json({ error: 'Notification not registered' }, 404);
    const now = Date.now();
    const throttle = await env.DB.prepare('INSERT INTO ticket_test_limits (id, last_sent) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET last_sent = excluded.last_sent WHERE last_sent <= ?').bind(id, now, now - 60000).run();
    if (!throttle.meta.changes) return json({ error: 'Please wait before trying again' }, 429);
    try {
      const push = await buildPushPayload({ data: JSON.stringify({ title: '通知のテスト', body: `${ticketEvent.title}の整理券通知テストです。`, url: `/tickets/${ticketEvent.id}/` }), options: { ttl: 300 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
      const result = await fetch(sub.endpoint, push);
      if (!result.ok) return json({ error: 'Push service rejected request' }, 502);
      return json({ ok: true });
    } catch { return json({ error: 'Push request failed' }, 502); }
  }
  if (url.pathname === '/ticket-unsubscribe') {
    await env.DB.prepare('DELETE FROM ticket_reminders_v2 WHERE event_id = ? AND id = ? AND token_hash = ?').bind(ticketEvent.id, id, tokenHash).run();
    return json({ ok: true });
  }
  if (url.pathname === '/ticket-subscribe') {
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
    await env.DB.prepare('INSERT INTO ticket_reminders_v2 (event_id, id, endpoint, p256dh, auth, token_hash, created) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(event_id, id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, token_hash=excluded.token_hash, created=excluded.created').bind(ticketEvent.id, id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now()).run();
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

async function ticketReminders(env, scheduledTime) {
  const date = new Date(scheduledTime + 9 * 3600000);
  const day = date.toISOString().slice(0, 10);
  const minute = date.getUTCHours() * 60 + date.getUTCMinutes();
  if (Date.now() >= scheduledTime + 60000) return;
  for (const event of ticketEvents) {
    if (!isTicketReminderDay(event.id, day, event.firstReminderDate, event.lastReminderDate)) continue;
    const remaining = event.hour * 60 + event.minute - minute;
    if (![10, 5].includes(remaining)) continue;
    let cursor = '';
    for (;;) {
      const { results } = await env.DB.prepare('SELECT * FROM ticket_reminders_v2 WHERE event_id = ? AND id > ? AND created <= ? ORDER BY id LIMIT 100').bind(event.id, cursor, scheduledTime).all();
      if (!results.length) break;
      for (const sub of results) {
        const job = `${event.id}:${day}:${remaining}`;
        const claim = await env.DB.prepare('INSERT OR IGNORE INTO ticket_deliveries_v2 (job_id, subscription_id, created) VALUES (?, ?, ?)').bind(job, sub.id, scheduledTime).run();
        if (!claim.meta.changes) continue;
        try {
          const request = await buildPushPayload({ data: JSON.stringify({ title: `整理券受付まであと${remaining}分`, body: `${event.title}：${event.description}`, url: `/tickets/${event.id}/` }), options: { ttl: 60 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
          const result = await fetch(sub.endpoint, request);
          if (result.status === 404 || result.status === 410) await env.DB.prepare('DELETE FROM ticket_reminders_v2 WHERE event_id = ? AND id = ?').bind(event.id, sub.id).run();
          else if (!result.ok) console.error('Ticket push delivery failed', result.status);
        } catch { console.error('Ticket push delivery failed'); }
      }
      cursor = results[results.length - 1].id;
      if (results.length < 100) break;
    }
  }
}

async function scheduledHandler(env) {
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
  const { results: jobs } = await env.DB.prepare('SELECT * FROM jobs WHERE created > ? ORDER BY created ASC LIMIT 5').bind(now - 86400000).all();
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
}

export default { fetch: fetchHandler, scheduled(event, env, ctx) { if (event.cron === '* * * * *') ctx.waitUntil(ticketReminders(env, event.scheduledTime)); else ctx.waitUntil(scheduledHandler(env)); } };
