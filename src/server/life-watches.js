import { buildPushPayload } from '@block65/webcrypto-web-push';
import { oshiCharacters } from '../data/oshi-characters.ts';

const day = 86_400_000;
const validItem = /^i-[a-z0-9-]{1,64}$/;
const validStore = /^[a-z0-9][a-z0-9-]{0,100}$/;
const characterTopics = new Set(oshiCharacters.map(name => 'character:' + name));
const validTopic = topic => typeof topic === 'string' && (characterTopics.has(topic)
  || (topic.startsWith('item:') && validItem.test(topic.slice(5)))
  || (topic.startsWith('store:') && validStore.test(topic.slice(6))));

export async function lifePreferences(env, payload, id, tokenHash, json) {
  const { action, topic, subscription } = payload;
  if (!['enable', 'disable', 'list'].includes(action) || (action !== 'list' && !validTopic(topic))) {
    return json({error: 'Invalid preference'}, 400);
  }
  const db = env.DB;
  const stale = () => json({error: 'Subscription token mismatch'}, 409);
  if (action === 'enable') {
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(subscription.keys?.p256dh || '') ||
        !/^[A-Za-z0-9_-]{16,40}$/.test(subscription.keys?.auth || '')) return json({error: 'Invalid keys'}, 400);
    const [device] = await db.batch([
      db.prepare('INSERT INTO life_devices (id,endpoint,p256dh,auth,token_hash) VALUES (?,?,?,?,?) '
        + 'ON CONFLICT(id) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth WHERE life_devices.token_hash=excluded.token_hash')
        .bind(id, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, tokenHash),
      db.prepare('INSERT OR IGNORE INTO life_topics (device_id,topic,created) SELECT id,?,? FROM life_devices WHERE id=? AND token_hash=?')
        .bind(topic, Date.now(), id, tokenHash),
    ]);
    if (!device.meta.changes) return stale();
  } else if (action === 'disable') {
    await db.batch([
      db.prepare('DELETE FROM life_topics WHERE topic=? AND device_id=? AND EXISTS (SELECT 1 FROM life_devices WHERE id=? AND token_hash=?)')
        .bind(topic, id, id, tokenHash),
      db.prepare('DELETE FROM life_devices WHERE id=? AND token_hash=? AND NOT EXISTS (SELECT 1 FROM life_topics WHERE device_id=?)')
        .bind(id, tokenHash, id),
    ]);
  }
  const {results} = await db.prepare('SELECT t.topic, d.token_hash FROM life_devices d LEFT JOIN life_topics t ON t.device_id=d.id WHERE d.id=? ORDER BY t.created')
    .bind(id).all();
  if (results.some(row => row.token_hash !== tokenHash)) return stale();
  return json({ok: true, topics: results.map(r => r.topic).filter(Boolean)});
}

function restockJobs(feed, now) {
  if (feed.version !== 1 || !Array.isArray(feed.reports)) throw new Error('Invalid restock feed');
  const today = new Date(now + 32_400_000).toISOString().slice(0,10);
  const jobs = [];
  for (const row of feed.reports) {
    const time = Date.parse(row.reportedAt);
    if (!Number.isFinite(time) || time > now || time <= now - day ||
        typeof row.id !== 'string' || !/^[a-z0-9-]{1,200}$/.test(row.id) ||
        !validStore.test(row.storeId) || typeof row.storeName !== 'string' || !Array.isArray(row.items) ||
        !['restock-announced','restock-confirmed'].includes(row.status)) continue;
    const confirmed = row.status === 'restock-confirmed';
    if (!confirmed && row.restockDate && row.restockDate < today) continue;
    const items = row.items.filter(item => validItem.test(item.id) && typeof item.name === 'string');
    const topics = new Map([['store:' + row.storeId, null]]);
    for (const item of items) for (const key of [item.id, ...item.aliases ?? []]) {
      if (validItem.test(key)) topics.set('item:' + key, item);
    }
    const title = (confirmed ? '再入荷報告' : '再入荷の予定') + '｜' + row.storeName;
    const path = /^\/(?:stock\/stores|shops)\/[a-z0-9-]+\/(?:#stock)?$/.test(row.path) ? row.path : '/stock/';
    jobs.push({ id: 'restock:' + row.id, time, topics, message(keys) {
      const ids = new Set(keys.map(key => topics.get(key)?.id).filter(Boolean));
      const matched = items.filter(item => ids.has(item.id));
      const product = matched[0];
      const count = keys.includes('store:' + row.storeId) ? row.count : matched.length;
      const label = product?.name ?? String(row.first || '店舗からのお知らせ');
      const others = count > 1 ? ' ほか' + (count - 1) + '件' : '';
      const date = !confirmed && row.restockDate ? row.restockDate.slice(5).replace('-', '/') + '予定　' : '';
      return { title, body: date + label.slice(0,120) + others + '（在庫は店舗でご確認ください）',
        url: product && count === 1 ? '/stock/items/#' + product.id : path };
    }});
  }
  return jobs;
}

async function newsJobs(db, news, now) {
  const published = new Map(news.filter(row => /^[a-z0-9-]+$/.test(row.slug)).map(row => ['news:' + row.slug, row]));
  const {results} = await db.prepare("SELECT id,created FROM jobs WHERE id LIKE 'news:%' AND created>?").bind(now - day).all();
  return results.flatMap(job => {
    const article = published.get(job.id);
    if (!Array.isArray(article?.characters) || !article.characters.length || typeof article.title !== 'string') return [];
    const topics = new Map(article.characters.map(name => ['character:' + name, name]).filter(([key]) => characterTopics.has(key)));
    return [{ id: job.id, time: job.created, topics, message(keys) {
      const who = keys.map(key => topics.get(key)).join('・');
      return { title: who + 'の新着記事', body: article.title.slice(0,120), url: '/news/' + article.slug + '/' };
    }}];
  });
}

async function push(env, device, message) {
  const request = await buildPushPayload({data: JSON.stringify(message), options: {ttl: 3600}},
    {endpoint: device.endpoint, keys: {auth: device.auth, p256dh: device.p256dh}, expirationTime: null},
    {subject: 'https://chiisoku.com/contact/', publicKey: env.VAPID_PUBLIC, privateKey: env.VAPID_PRIVATE});
  return fetch(device.endpoint, request);
}

// A single claim per endpoint and notice covers multiple matched products, shops or characters.
// Expired leases allow a later pass to retry transient failures. No backfill before opt-in.
export async function deliverWatches(env, news, now, send = push) {
  const db = env.DB;
  const active = await db.prepare("SELECT MAX(topic LIKE 'character:%') AS articles, MAX(topic NOT LIKE 'character:%') AS stock FROM life_topics").first();
  if (!active?.articles && !active?.stock) return;
  const jobs = active.articles ? await newsJobs(db, news, now) : [];
  if (active.stock) {
    try {
      const response = await fetch('https://chiisoku.com/restock-feed.json');
      if (!response.ok) throw new Error('Restock feed unavailable');
      jobs.push(...restockJobs(await response.json(), now));
    } catch { console.error('Restock feed unavailable'); }
  }
  await db.prepare('DELETE FROM life_deliveries WHERE claimed<?').bind(now - 7 * day).run();
  if (!jobs.length) return;
  const queue = jobs.map(job => ({id: job.id, time: job.time, topics: [...job.topics.keys()]}));
  const {results} = await db.prepare(
    "WITH targets AS (SELECT json_extract(j.value,'$.id') event_id, json_extract(j.value,'$.time') published, k.value AS topic "
    + "FROM json_each(?) j, json_each(j.value,'$.topics') k) "
    + 'SELECT d.id,d.endpoint,d.auth,d.p256dh,t.event_id,json_group_array(t.topic) matches FROM targets t '
    + 'JOIN life_topics w ON w.topic=t.topic AND w.created<t.published JOIN life_devices d ON d.id=w.device_id '
    + 'LEFT JOIN life_deliveries sent ON sent.device_id=d.id AND sent.event_id=t.event_id '
    + 'WHERE (sent.claimed IS NULL OR (sent.delivered IS NULL AND sent.claimed<? AND sent.attempts<4)) '
    + "AND (t.event_id NOT LIKE 'news:%' OR (NOT EXISTS (SELECT 1 FROM subscriptions s WHERE s.id=d.id AND s.created<=t.published) "
    + 'AND NOT EXISTS (SELECT 1 FROM deliveries g WHERE g.job_id=t.event_id AND g.subscription_id=d.id))) '
    + 'GROUP BY d.id,t.event_id ORDER BY t.published, d.id LIMIT 16'
  ).bind(JSON.stringify(queue), now - 300_000).all();
  const byId = new Map(jobs.map(job => [job.id, job]));
  for (const sub of results) {
    const job = byId.get(sub.event_id);
    const matches = JSON.parse(sub.matches);
    const claim = await db.prepare('INSERT INTO life_deliveries (device_id,event_id,claimed) '
      + 'SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM life_topics WHERE device_id=? AND topic IN (SELECT value FROM json_each(?)) AND created<?) '
      + 'ON CONFLICT(device_id,event_id) DO UPDATE SET claimed=excluded.claimed, attempts=attempts+1 '
      + 'WHERE delivered IS NULL AND claimed<? AND attempts<4')
      .bind(sub.id, job.id, now, sub.id, sub.matches, job.time, now - 300_000).run();
    if (!claim.meta.changes) continue;
    try {
      const response = await send(env, sub, job.message(matches));
      if (response.status === 410 || response.status === 404) {
        await db.prepare('DELETE FROM life_devices WHERE id=?').bind(sub.id).run();
      } else if (response.ok) {
        await db.prepare('UPDATE life_deliveries SET delivered=? WHERE device_id=? AND event_id=?').bind(now, sub.id, job.id).run();
      }
    } catch { console.error('Personal notification delivery failed'); }
  }
}
