import ticketEvents from '../data/ticket-reminders.json' with { type: 'json' };
import { isTicketReminderDay } from '../data/ticket-reminder-dates.js';
import { buildPushPayload } from '@block65/webcrypto-web-push';

const ORIGIN = 'https://chiisoku.com';
const ALLOWED_HOSTS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|(?:[a-z0-9-]+\.)*notify\.windows\.com)$/i;
const headers = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', 'Vary': 'Origin' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const digest = async s => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), x => x.toString(16).padStart(2, '0')).join('');

async function marketHealth(env) {
  const { results } = await env.DB.prepare("SELECT key, value FROM state WHERE key IN ('official-market-last-success', 'official-market-last-error')").all();
  const byKey = new Map(results.map(({ key, value }) => [key, value]));
  const lastCheckedAt = Number(byKey.get('official-market-last-success')) || null;
  const status = byKey.has('official-market-last-error') ? 'unavailable'
    : !lastCheckedAt ? 'pending' : Date.now() - lastCheckedAt > 90 * 60_000 ? 'stale' : 'ready';
  return { lastCheckedAt, status };
}

async function fetchHandler(request, env) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (url.pathname === '/ticket-capabilities' && request.method === 'GET') {
    return json({ events: ticketEvents.map(event => event.id) });
  }
  if (url.pathname === '/key' && request.method === 'GET') return json({ key: env.VAPID_PUBLIC });
  if (url.pathname === '/market-events' && request.method === 'GET') {
    const [{ results }, health] = await Promise.all([
      env.DB.prepare('SELECT id, title, event_type, checked_at, product_url FROM official_market_events ORDER BY checked_at DESC LIMIT 100').all(),
      marketHealth(env),
    ]);
    return json({ events: results, ...health });
  }
  if (request.method !== 'POST' || !['/subscribe', '/unsubscribe', '/ticket-subscribe', '/ticket-unsubscribe', '/ticket-test', '/test', '/market-subscribe', '/market-unsubscribe'].includes(url.pathname)) return json({ error: 'Not found' }, 404);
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
  if (url.pathname === '/market-unsubscribe') {
    await env.DB.prepare('DELETE FROM official_market_subscriptions WHERE id = ? AND token_hash = ?').bind(id, tokenHash).run();
    return json({ ok: true });
  }
  if (url.pathname === '/market-subscribe') {
    if ((await marketHealth(env)).status !== 'ready') return json({ error: 'Monitoring unavailable' }, 503);
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') || !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({ error: 'Invalid keys' }, 400);
    await env.DB.prepare('INSERT INTO official_market_subscriptions (id, endpoint, p256dh, auth, token_hash, created) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, token_hash=excluded.token_hash').bind(id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash, Date.now()).run();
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

async function scheduledMarket(env) {
  try { await monitorOfficialMarket(env); }
  catch (error) {
    const reason = error instanceof Error ? error.message.slice(0, 300) : 'unknown error';
    console.error('Official market monitor failed', reason);
    const previous = await env.DB.prepare("SELECT value FROM state WHERE key = 'official-market-failures'").first();
    const failures = Math.min((Number(previous?.value) || 0) + 1, 16);
    const retryAfter = Date.now() + Math.min(900000 * (2 ** (failures - 1)), 21600000);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO state (key, value) VALUES ('official-market-failures', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(failures)),
      env.DB.prepare("INSERT INTO state (key, value) VALUES ('official-market-retry-after', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(retryAfter)),
      env.DB.prepare("INSERT INTO state (key, value) VALUES ('official-market-last-error', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(reason),
    ]);
  }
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

const MARKET_COLLECTIONS = [
  { handle: 'restock', availableFilter: '?filter.v.availability=1' },
  { handle: 'preorder', availableFilter: '?filter.v.availability=1' },
];

function decodeMarketText(value) {
  return value.replace(/<[^>]*>/gu, ' ').replace(/&amp;/gu, '&').replace(/&quot;/gu, '"').replace(/&#39;|&apos;/gu, "'").replace(/&lt;/gu, '<').replace(/&gt;/gu, '>').replace(/&#(\d+);/gu, (_, code) => String.fromCodePoint(Number(code))).replace(/&#x([\da-f]+);/giu, (_, code) => String.fromCodePoint(Number.parseInt(code, 16))).replace(/\s+/gu, ' ').trim();
}

function parseMarketProducts(html, collection, filteredAvailable) {
  const products = new Map();
  const links = /href="\/collections\/(?:restock|preorder)\/products\/([^"]+)"/gu;
  for (const match of html.matchAll(links)) {
    const handle = match[1];
    if (products.has(handle)) continue;
    const start = html.lastIndexOf('<li', match.index);
    const end = html.indexOf('</li>', match.index);
    if (start < 0 || end < 0) continue;
    const card = html.slice(start, end + 5);
    const titleStart = card.indexOf('class="full-unstyled-link"');
    if (titleStart < 0) continue;
    const titleOpen = card.indexOf('>', titleStart);
    const titleEnd = card.indexOf('</a>', titleOpen);
    if (titleOpen < 0 || titleEnd < 0) continue;
    const title = decodeMarketText(card.slice(titleOpen + 1, titleEnd));
    if (!title) continue;
    const unavailable = !filteredAvailable && /売り切れ|在庫切れ/u.test(decodeMarketText(card));
    products.set(handle, {
      handle,
      title,
      url: `https://chiikawamarket.jp/products/${encodeURIComponent(handle)}`,
      available: filteredAvailable || !unavailable,
      preorder: collection === 'preorder',
      madeToOrder: false,
    });
  }
  return [...products.values()];
}

async function fetchMarketCollection(collection, filteredAvailable) {
  const query = filteredAvailable ? collection.availableFilter : '';
  const pageUrl = page => `https://chiikawamarket.jp/collections/${collection.handle}${query}${query ? '&' : '?'}section_id=main-collection-product-grid&page=${page}`;
  const fetchPage = async page => {
    const response = await fetch(pageUrl(page), { headers: { Accept: 'text/html' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`Official market unavailable: ${collection.handle} page ${page} (${response.status})`);
    const html = await response.text();
    if (!html.includes('id="shopify-section-main-collection-product-grid"')) throw new Error(`Official market page structure changed: ${collection.handle} page ${page}`);
    const countMatch = html.match(/<span id="ProductCountDesktop">\s*([\d,]+)/u);
    if (!countMatch) throw new Error(`Official market count missing: ${collection.handle} page ${page}`);
    const expectedCount = Number(countMatch[1].replaceAll(',', ''));
    const products = parseMarketProducts(html, collection.handle, filteredAvailable);
    if (!products.length && expectedCount > 0) throw new Error(`No products parsed: ${collection.handle} page ${page}`);
    return { html, expectedCount, products };
  };
  const first = await fetchPage(1);
  const lastPage = Math.max(1, ...[...first.html.matchAll(/[?&]page=(\d+)/gu)].map(match => Number(match[1])).filter(Number.isFinite));
  if (lastPage > 100 || first.expectedCount > 10000) throw new Error(`Unexpected official collection size: ${collection.handle}`);
  const pages = [first];
  for (let page = 2; page <= lastPage; page += 4) {
    const batch = await Promise.all(Array.from({ length: Math.min(4, lastPage - page + 1) }, (_, index) => fetchPage(page + index)));
    pages.push(...batch);
  }
  const products = new Map(pages.flatMap(page => page.products).map(product => [product.handle, product]));
  if (products.size !== first.expectedCount) throw new Error(`Incomplete official collection parse: ${collection.handle} expected ${first.expectedCount}, found ${products.size}`);
  if (pages.some(page => page.expectedCount !== first.expectedCount)) throw new Error(`Official collection changed during scan: ${collection.handle}`);
  return [...products.values()];
}

async function marketProductIsMadeToOrder(product) {
  const response = await fetch(product.url, { headers: { Accept: 'text/html' }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) {
    const error = new Error(`Official product unavailable (${response.status})`);
    error.retryAfterMs = Number(response.headers.get('retry-after')) * 1000 || 0;
    throw error;
  }
  const html = await response.text();
  const tagNotes = html.indexOf('product__tagNotes');
  if (tagNotes < 0) throw new Error('Official product detail structure changed');
  const details = html.slice(tagNotes, tagNotes + 16000);
  if (/受注生産(?:では|じゃ)(?:ございません|ありません)|受注販売ではありません/u.test(details)) return false;
  return /受注生産|受注販売|受注受付中/u.test(decodeMarketText(details));
}

async function monitorOfficialMarket(env) {
  const now = Date.now();
  const retryAfter = await env.DB.prepare("SELECT value FROM state WHERE key = 'official-market-retry-after'").first();
  if (Number(retryAfter?.value) > now) return;
  const initialized = await env.DB.prepare("SELECT value FROM state WHERE key = 'official-market-initialized'").first();
  const products = new Map();
  for (const collection of MARKET_COLLECTIONS) {
    const listed = await fetchMarketCollection(collection, Boolean(initialized));
    for (const product of listed) {
      const existing = products.get(product.handle);
      if (existing) {
        existing.available ||= product.available;
        existing.preorder ||= product.preorder;
      } else products.set(product.handle, product);
    }
  }

  const { results: stored } = await env.DB.prepare('SELECT handle, title, product_url, available, preorder, made_to_order, order_checked_at, order_retry_after, order_failures FROM official_market_products').all();
  const prior = new Map(stored.map(row => [row.handle, { available: Number(row.available) === 1, preorder: Number(row.preorder) === 1, madeToOrder: Number(row.made_to_order) === 1, orderCheckedAt: Number(row.order_checked_at) || null, orderRetryAfter: Number(row.order_retry_after) || null, orderFailures: Number(row.order_failures) || 0, title: row.title, url: row.product_url }]));
  if (initialized) {
    for (const [handle, previous] of prior) {
      if (previous.available && !products.has(handle)) {
        products.set(handle, { handle, title: previous.title, url: previous.url, available: false, preorder: previous.preorder, madeToOrder: previous.madeToOrder, orderCheckedAt: previous.orderCheckedAt, orderRetryAfter: previous.orderRetryAfter, orderFailures: previous.orderFailures });
      }
    }
  }

  const entries = [...products.values()];
  const changes = [];
  for (const product of entries) {
    const state = prior.get(product.handle);
    product.orderCheckedAt = state?.orderCheckedAt || null;
    product.orderRetryAfter = state?.orderRetryAfter || null;
    product.orderFailures = state?.orderFailures || 0;
    if (product.available && product.preorder && (!state?.available || !state.preorder || !state.orderCheckedAt || now - state.orderCheckedAt >= 86400000) && (!product.orderRetryAfter || now >= product.orderRetryAfter)) {
      try {
        product.madeToOrder = await marketProductIsMadeToOrder(product);
        product.orderCheckedAt = now;
        product.orderRetryAfter = null;
        product.orderFailures = 0;
      } catch (error) {
        product.madeToOrder = Boolean(state?.available && state.preorder && state.madeToOrder);
        product.orderFailures += 1;
        const retryMs = Number(error?.retryAfterMs) || Math.min(900000 * (2 ** (product.orderFailures - 1)), 21600000);
        product.orderRetryAfter = now + retryMs;
        console.error('Official market product check failed', error instanceof Error ? error.message : 'unknown error');
      }
    } else if (product.available && product.preorder && state?.available && state.preorder) {
      product.madeToOrder = state.madeToOrder;
    } else if (!product.available || !product.preorder) {
      product.orderCheckedAt = null;
      product.orderRetryAfter = null;
      product.orderFailures = 0;
    }
    if (!initialized) continue;
    let type = '';
    if (!state && product.available) type = product.madeToOrder ? 'made_to_order' : product.preorder ? 'preorder' : 'available';
    else if (!state) type = 'listed';
    else if (!state.available && product.available) type = product.madeToOrder ? 'made_to_order' : product.preorder ? 'preorder' : 'stock';
    else if (state.available && !product.available) type = 'unlisted';
    else if (!state.madeToOrder && product.madeToOrder && product.available) type = 'made_to_order';
    else if (!state.preorder && product.preorder && product.available) type = 'preorder';
    if (type) changes.push({ handle: product.handle, type, id: `official-market:${type}:${product.handle}:${now}` });
  }

  const changeByHandle = new Map(changes.map(change => [change.handle, change]));
  for (let start = 0; start < entries.length; start += 40) {
    const chunk = entries.slice(start, start + 40);
    const statements = [];
    for (const product of chunk) {
      statements.push(env.DB.prepare('INSERT INTO official_market_products (handle, title, product_url, available, preorder, made_to_order, checked_at, order_checked_at, order_retry_after, order_failures) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(handle) DO UPDATE SET title=excluded.title, product_url=excluded.product_url, available=excluded.available, preorder=excluded.preorder, made_to_order=excluded.made_to_order, checked_at=excluded.checked_at, order_checked_at=excluded.order_checked_at, order_retry_after=excluded.order_retry_after, order_failures=excluded.order_failures').bind(product.handle, product.title.slice(0, 300), product.url, product.available ? 1 : 0, product.preorder ? 1 : 0, product.madeToOrder ? 1 : 0, now, product.orderCheckedAt || null, product.orderRetryAfter || null, product.orderFailures || 0));
      const change = changeByHandle.get(product.handle);
      if (change) statements.push(env.DB.prepare('INSERT OR IGNORE INTO official_market_events (id, handle, title, event_type, checked_at, product_url) VALUES (?, ?, ?, ?, ?, ?)').bind(change.id, product.handle, product.title.slice(0, 300), change.type, now, product.url));
    }
    await env.DB.batch(statements);
  }
  if (!initialized) await env.DB.prepare("INSERT OR IGNORE INTO state (key, value) VALUES ('official-market-initialized', '1')").run();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO state (key, value) VALUES ('official-market-last-success', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(String(now)),
    env.DB.prepare("DELETE FROM state WHERE key IN ('official-market-failures', 'official-market-retry-after', 'official-market-last-error')"),
  ]);
  await deliverOfficialMarketEvents(env, now);
  await env.DB.prepare('DELETE FROM official_market_events WHERE checked_at < ?').bind(now - 7776000000).run();
  await env.DB.prepare('DELETE FROM official_market_deliveries WHERE event_id NOT IN (SELECT id FROM official_market_events)').run();
  await env.DB.prepare('DELETE FROM official_market_delivery_attempts WHERE event_id NOT IN (SELECT id FROM official_market_events)').run();
}

async function deliverOfficialMarketEvents(env, now) {
  const cutoff = now - 7776000000;
  const { results: events } = await env.DB.prepare("SELECT e.* FROM official_market_events e WHERE e.event_type NOT IN ('unlisted', 'listed') AND e.checked_at >= ? AND EXISTS (SELECT 1 FROM official_market_subscriptions s WHERE s.created <= e.checked_at AND NOT EXISTS (SELECT 1 FROM official_market_deliveries d WHERE d.event_id = e.id AND d.subscription_id = s.id) AND NOT EXISTS (SELECT 1 FROM official_market_delivery_attempts a WHERE a.event_id = e.id AND a.subscription_id = s.id AND (a.attempts >= 5 OR a.retry_after > ?))) ORDER BY e.checked_at ASC LIMIT 100").bind(cutoff, now).all();
  for (const event of events) {
    let cursor = '';
    for (;;) {
      const { results: subscribers } = await env.DB.prepare('SELECT s.* FROM official_market_subscriptions s WHERE s.id > ? AND s.created <= ? AND NOT EXISTS (SELECT 1 FROM official_market_deliveries d WHERE d.event_id = ? AND d.subscription_id = s.id) AND NOT EXISTS (SELECT 1 FROM official_market_delivery_attempts a WHERE a.event_id = ? AND a.subscription_id = s.id AND (a.attempts >= 5 OR a.retry_after > ?)) ORDER BY s.id LIMIT 100').bind(cursor, event.checked_at, event.id, event.id, now).all();
      if (!subscribers.length) break;
      for (const sub of subscribers) {
        try {
          const title = event.event_type === 'made_to_order' ? '公式通販に受注商品表示' : event.event_type === 'preorder' ? '公式通販で予約受付' : event.event_type === 'available' ? '公式通販で販売中を確認' : '公式通販で販売再開';
          const request = await buildPushPayload({ data: JSON.stringify({ title, body: `${event.title.slice(0, 100)}（確認時点の情報）`, url: '/official-market/' }), options: { ttl: 300 } }, { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth }, expirationTime: null }, { subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE });
          const response = await fetch(sub.endpoint, request);
          if (response.status === 404 || response.status === 410) await env.DB.prepare('DELETE FROM official_market_subscriptions WHERE id = ?').bind(sub.id).run();
          else if (!response.ok) await recordMarketDeliveryFailure(env, event.id, sub.id, now, `HTTP ${response.status}`);
          else {
            await env.DB.prepare('INSERT OR IGNORE INTO official_market_deliveries (event_id, subscription_id, delivered_at) VALUES (?, ?, ?)').bind(event.id, sub.id, now).run();
            await env.DB.prepare('DELETE FROM official_market_delivery_attempts WHERE event_id = ? AND subscription_id = ?').bind(event.id, sub.id).run();
          }
        } catch { await recordMarketDeliveryFailure(env, event.id, sub.id, now, 'request failed'); }
      }
      cursor = subscribers[subscribers.length - 1].id;
      if (subscribers.length < 100) break;
    }
  }
}

async function recordMarketDeliveryFailure(env, eventId, subscriptionId, now, reason) {
  const previous = await env.DB.prepare('SELECT attempts FROM official_market_delivery_attempts WHERE event_id = ? AND subscription_id = ?').bind(eventId, subscriptionId).first();
  const attempts = (Number(previous?.attempts) || 0) + 1;
  const retryAfter = attempts >= 5 ? now + 7776000000 : now + Math.min(60000 * (6 ** (attempts - 1)), 172800000);
  await env.DB.prepare('INSERT INTO official_market_delivery_attempts (event_id, subscription_id, attempts, retry_after, last_error) VALUES (?, ?, ?, ?, ?) ON CONFLICT(event_id, subscription_id) DO UPDATE SET attempts=excluded.attempts, retry_after=excluded.retry_after, last_error=excluded.last_error').bind(eventId, subscriptionId, attempts, retryAfter, reason).run();
  console.error('Official market push delivery failed', reason, `attempt ${attempts}/5`);
}

export default { fetch: fetchHandler, scheduled(event, env, ctx) { if (event.cron === '* * * * *') ctx.waitUntil(ticketReminders(env, event.scheduledTime)); else { ctx.waitUntil(scheduledNews(env)); ctx.waitUntil(scheduledMarket(env)); } } };
