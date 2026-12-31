import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/server/push-worker.js';
import { deliverWatches } from '../src/server/life-watches.js';

const token = '00000000-0000-4000-a000-000000000001';
const origin = 'https://chiisoku.com';
const subscription = { endpoint: 'https://fcm.googleapis.com/local-test',
  keys: {p256dh: 'x'.repeat(87), auth:'y'.repeat(24)} };
const reportTime = n => new Date(n + 32_400_000).toISOString().slice(0,19) + '+09:00';
const report = now => ({
  id:'store-restock-123', reportedAt:reportTime(now - 120_000), storeId:'store', storeName:'駅前店',
  status:'restock-confirmed', items:[{id:'i-1', aliases:['i-old'], name:'ポーチ'},{id:'i-2',aliases:[],name:'タオル'}],
  first:'ポーチ', count:2, path:'/shops/store/#stock',
});

function setup(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec('PRAGMA foreign_keys=ON; CREATE TABLE jobs(id TEXT PRIMARY KEY, created INTEGER,title TEXT,body TEXT,url TEXT); '
    + 'CREATE TABLE subscriptions(id TEXT PRIMARY KEY,created INTEGER, endpoint TEXT,p256dh TEXT,auth TEXT); '
    + 'CREATE TABLE deliveries(job_id TEXT,subscription_id TEXT,PRIMARY KEY(job_id,subscription_id));');
  const migration = readFileSync(new URL('../workers/push/migrations/0006_life_watches.sql',import.meta.url),'utf8');
  db.exec(migration);
  db.exec(migration);
  const env = {DB:{
    prepare(sql) {
      const stmt = db.prepare(sql);
      function bind(...args) {
        return {bind, first:async () => stmt.get(...args), all:async () => ({results:stmt.all(...args)}),
          run:async () => ({meta:{changes:stmt.run(...args).changes}})};
      }
      return bind();
    },
    async batch(statements) {
      db.exec('BEGIN');
      try {
        const results = [];
        for (const stmt of statements) results.push(await stmt.run());
        db.exec('COMMIT');
        return results;
      } catch (err) {db.exec('ROLLBACK');throw err;}
    },
  }};
  const now = Date.now() + 900_000;
  const feed = {version:1,reports:[report(now)]};
  const fetched = [];
  t.mock.method(globalThis,'fetch',async url => {
    fetched.push(url);
    assert.equal(url, origin + '/restock-feed.json');
    return Response.json(feed);
  });
  const sent = [];
  let status = 201;
  const send = async (_,sub,message) => {
    assert.equal(sub.endpoint,subscription.endpoint);
    sent.push(message);
    return new Response(null,{status});
  };
  async function change(topic, action = 'enable', extra = {}, originHeader = origin) {
    return worker.fetch(new Request('https://notify.chiisoku.com/life-watch',{method:'POST',
      headers:{Origin:originHeader,'Content-Type':'application/json'},
      body:JSON.stringify({subscription,token,action,topic,...extra})}),env);
  }
  return {db,env,now,feed,fetched,sent,send,change,respond: n => {status = n;}};
}

test('requires a supported origin, explicit topic, valid key material and matching registration token',async t => {
  const {env,db,change,fetched} = setup(t);
  const capabilities = await worker.fetch(new Request('https://notify.chiisoku.com/life-capabilities'),env);
  assert.equal((await capabilities.json()).version,1);
  assert.equal((await change('character:うさぎ','enable',{},'https://example.org')).status,403);
  assert.equal((await change('character:invalid')).status,400);
  assert.equal((await change('item:abc')).status,400);
  assert.equal((await change('item:i-1','enable',{subscription:{endpoint:subscription.endpoint}})).status,400);
  assert.equal((await change('item:i-1','enable',{subscription:{...subscription,endpoint:'https://example.org/push'}})).status,400);
  assert.equal((await change('item:i-1')).status,200);
  const original = db.prepare('SELECT created FROM life_topics').get().created;
  assert.equal((await change('item:i-1')).status,200);
  assert.equal(db.prepare('SELECT created FROM life_topics').get().created,original);
  for (const mode of ['list','disable','enable']) {
    assert.equal((await change('item:i-1',mode,{token:crypto.randomUUID()})).status,409);
  }
  assert.deepEqual(await (await change(null,'list')).json(),{ok:true,topics:['item:i-1']});
  assert.deepEqual(await (await change('item:i-1','disable')).json(),{ok:true,topics:[]});
  assert.equal(db.prepare('SELECT COUNT(*) n FROM life_devices').get().n,0);
  assert.equal(fetched.length,0);
});

test('overlapping store, current and legacy item interests receive one notice, even on overlapping runs', async t => {
  const {db,env,change,now,feed,sent,send} = setup(t);
  for (const topic of ['store:store','item:i-old','item:i-2']) await change(topic);
  feed.reports.push(
    {...report(now),id:'old',reportedAt:reportTime(now-1_000_000)},
    {...report(now),id:'future',reportedAt:reportTime(now+60_000)},
    {...report(now),id:'expired',reportedAt:reportTime(now-90_000_000)},
    {...report(now),id:'missing',status:'sold-out-reported'},
    {...report(now),id:'past-plan',status:'restock-announced',restockDate:'2020-01-01'},
  );
  await Promise.all([deliverWatches(env,[],now,send),deliverWatches(env,[],now,send)]);
  await deliverWatches(env,[],now+1000,send);
  assert.equal(sent.length,1);
  assert.match(sent[0].title,/再入荷報告/);
  assert.match(sent[0].body,/ポーチ ほか1件/);
  assert.equal(sent[0].url,'/shops/store/#stock');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM life_deliveries WHERE delivered IS NOT NULL').get().n,1);
  await change('store:store','disable');
  await change('item:i-2','disable');
  feed.reports = [{...report(now),id:'only-alias',status:'restock-announced'}];
  await deliverWatches(env,[],now,send);
  assert.equal(sent[1].url,'/stock/items/#i-1');
  assert.match(sent[1].title,/予定/);
  await change('item:i-old','disable');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM life_deliveries').get().n,0);
});

test('new articles match selected characters once, skipping general subscriptions and general deliveries', async t => {
  const {db,env,change,now,fetched,sent,send} = setup(t);
  const news = ['both','unrelated','ignored','already','old'].map(slug => ({
    slug,title:'記事 ' + slug,characters:slug === 'unrelated' ? ['ラッコ'] : ['うさぎ','ハチワレ'],
  }));
  await deliverWatches(env,news,now,send);
  for (const topic of ['character:うさぎ','character:ハチワレ']) await change(topic);
  const insert = db.prepare('INSERT INTO jobs(id,created) VALUES (?,?)');
  insert.run('news:both',now-12000);
  insert.run('news:unrelated',now-12000);
  insert.run('news:ignored',now-1000);
  insert.run('news:already',now-12000);
  insert.run('news:old',now-1_000_000);
  db.prepare('INSERT INTO subscriptions(id,created) SELECT id,? FROM life_devices').run(now-5000);
  db.exec("INSERT INTO deliveries SELECT 'news:already',id FROM life_devices");
  await deliverWatches(env,news,now,send);
  assert.equal(sent.length,1);
  assert.equal(sent[0].url,'/news/both/');
  assert.ok(sent[0].title.includes('ハチワレ') && sent[0].title.includes('うさぎ'));
  assert.equal(fetched.length,0);
});

test('transient errors are retried on later runs and expired subscriptions are removed', async t => {
  const {db,env,change,now,sent,send,respond} = setup(t);
  await change('store:store');
  respond(503);
  await deliverWatches(env,[],now,send);
  await deliverWatches(env,[],now+1000,send);
  assert.equal(sent.length,1);
  assert.equal(sent[0].url,'/shops/store/#stock');
  respond(410);
  await deliverWatches(env,[],now+900_000,send);
  assert.equal(sent.length,2);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM life_devices').get().n,0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM life_topics').get().n,0);
});

test('the existing clock advances beyond completed batches and never duplicates a character article or restock', async t => {
  const {env,db,change,now,feed} = setup(t);
  db.exec("CREATE TABLE state(key TEXT PRIMARY KEY,value TEXT); INSERT INTO state VALUES ('initialized','1');");
  for (const name of ['0002_official_market','0003_official_market_order_status']) {
    db.exec(readFileSync(new URL('../workers/push/migrations/' + name + '.sql',import.meta.url),'utf8'));
  }
  const keys = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  env.VAPID_PUBLIC = Buffer.from(await crypto.subtle.exportKey('raw',keys.publicKey)).toString('base64url');
  env.VAPID_PRIVATE = (await crypto.subtle.exportKey('jwk',keys.privateKey)).d;
  const device = {endpoint: subscription.endpoint,keys:{p256dh:env.VAPID_PUBLIC,auth:Buffer.alloc(16,1).toString('base64url')}};
  for (const topic of ['character:うさぎ','store:store','item:i-1']) {
    assert.equal((await change(topic,'enable',{subscription:device})).status,200);
  }
  db.prepare('INSERT INTO subscriptions SELECT id,?,endpoint,p256dh,auth FROM life_devices').run(now-600_000);
  for (let i=0;i<10;i++) db.prepare('INSERT INTO jobs(id,created,title,body,url) VALUES (?,?,?,?,?)')
    .run('event:' + i,now-120_000,'Event','test','/events/');
  const sent = [];
  const schedule = t.mock.method(Date,'now',() => now);
  t.mock.method(globalThis,'fetch', async (url,request) => {
    if (url === origin + '/feed.json') return Response.json({news:[{slug:'new-one',title:'記事',characters:['うさぎ']}],events:[]});
    if (url === origin + '/restock-feed.json') return Response.json(feed);
    assert.equal(url,device.endpoint);
    assert.ok(request.body);
    sent.push(url);
    return new Response(null,{status:201});
  });
  for (let run=0;run<4;run++) {
    const tick = now + run * 900_000;
    schedule.mock.mockImplementation(() => tick);
    const pending = [];
    worker.scheduled({cron:'*/15 * * * *',scheduledTime:tick},env,{waitUntil: job => pending.push(job)});
    await Promise.all(pending);
  }
  assert.equal(sent.length,12);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM deliveries WHERE job_id='news:new-one'").get().n,1);
  assert.deepEqual(db.prepare('SELECT event_id FROM life_deliveries').all().map(row => row.event_id), ['restock:store-restock-123']);
});
