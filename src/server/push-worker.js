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
  if (request.method !== 'POST' || !['/subscribe', '/unsubscribe'].includes(url.pathname)) return json({ error: 'Not found' }, 404);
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
  if (url.pathname === '/unsubscribe') {
    await env.DB.prepare('DELETE FROM subscriptions WHERE id = ? AND token_hash = ?').bind(id, tokenHash).run();
    return json({ ok: true });
  }
  if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
  await env.DB.prepare('INSERT INTO subscriptions (id, endpoint, p256dh, auth, token_hash, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, token_hash=excluded.token_hash').bind(id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now()).run();
  return json({ ok: true });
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

export default { fetch: fetchHandler, scheduled(_event, env, ctx) { ctx.waitUntil(scheduledHandler(env)); } };
