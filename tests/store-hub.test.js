import test from 'node:test';
import assert from 'node:assert/strict';
import { shops } from '../src/data/shops.ts';
import { buildStoreDatabase, itemId } from '../src/data/store-database.ts';
import { createIdentifier, normal } from '../src/data/store-product-lines.ts';
import { categoryFor, latestStatusLabel, matchHistory, namedCharacters, searchedCharacter, stockStatusLabel } from '../src/data/store-stock-display.ts';
import { storeCollections } from '../src/data/store-assortments.ts';
import { storeNews } from '../src/data/store-news.ts';
import stock from '../src/data/stock-reports.json' with { type: 'json' };

const branch = 'mogumogu-otaru';
const other = 'mogumogu-kawagoe';
const title = 'サンプル';
const record = (storeId, price, scope = 'shared', name = title) =>
  ({ storeId, name, price, scope, source: 'https://example.com/' + storeId, family: 'mogumogu' });
const report = (storeId, day, status, products = [title]) => ({
  id: storeId + day, storeId, storeName: storeId, region: '関東', status,
  reportedAt: day + 'T15:36:00+09:00', products, note: '告知', sourceLabel: '公式X', sourceUrl: 'https://example.com/' + storeId + '/' + day,
});
function populate(listings, reports = [], notices = []) {
  return buildStoreDatabase({ stores: shops, listings, reports, notices, identify: createIdentifier(listings, []) });
}

test('the store and item views share prices and history without filling in availability at another branch', () => {
  const data = populate([record(branch, 995), record(other, 1050)], [
    report(branch, '2026-12-02', 'sold-out-reported'), report(branch, '2026-12-01', 'restock-confirmed'),
  ]);
  try {
    const item = data.items.get(itemId(normal(title)));
    assert.equal(item.stores.length, 2);
    const a = data.byStore.get(branch)[0];
    const b = data.byStore.get(other)[0];
    assert.equal(a.item, b.item);
    assert.equal(a.record.listings[0].price, 995);
    assert.equal(b.record.listings[0].price, 1050);
    assert.equal(a.record.variants[0].events[0].status, 'sold-out-reported');
    assert.equal(a.record.variants[0].events.length, 2);
    assert.equal(b.record.variants.length, 0);
    assert.deepEqual(data.db.prepare('SELECT status FROM latest_announcements ORDER BY shop_id').all().map(r => r.status),
      [null, 'sold-out-reported']);
    assert.deepEqual(data.db.prepare('PRAGMA foreign_key_check').all(), []);
  } finally { data.db.close(); }
});

test('same name never moves exclusive goods or event observations to another shop', () => {
  const data = populate([record(branch, 650, 'exclusive'), record(other, 600, 'exclusive')],
    [report('temporary-fair', '2026-12-01', 'sold-out-reported')]);
  try {
    assert.equal(data.items.size, 3);
    assert.equal(data.byStore.get(branch)[0].record.variants.length, 0);
    assert.equal(data.byStore.get('temporary-fair')[0].record.listings.length, 0);
    assert.equal(data.db.prepare("SELECT permanent FROM shops WHERE id='temporary-fair'").get().permanent, 0);
  } finally { data.db.close(); }
});

test('known variants join a single listing without combining their histories', () => {
  const store = 'chiikawa-land-yokohama';
  const product = 'ラバーストラップキーホルダー';
  const listings = [{ ...record(store, 770, 'shared', product), family: 'land' }];
  const data = populate(listings, [
    report(store, '2026-12-02', 'restock-confirmed', [product + '（モモンガ）']),
    report(store, '2026-12-01', 'sold-out-reported', [product + '（古本屋）']),
  ]);
  try {
    assert.equal(data.items.size, 1);
    const { record: row, item } = data.byStore.get(store)[0];
    assert.deepEqual(row.variants.map(v => v.name), ['モモンガ', '古本屋']);
    assert.equal(row.variants[0].events.length, 1);
    assert.equal(data.db.prepare('SELECT count(*) n FROM latest_announcements').get().n, 2);
    assert.ok(item.previousIds.includes(itemId(normal(product + '（古本屋）') + '\0' + store)));
  } finally { data.db.close(); }
});

test('Otaru restocks update each named character and size, retaining the original post text', () => {
  const posted = [
    'シマエナガなOTARUのおみやげキーホルダー（ちいかわ・ハチワレ・うさぎ・モモンガ）',
    '小樽限定 レトロ看板なスマホに貼れるステッカー（ちいかわ・うさぎ・シーサー・くりまんじゅう）',
    '小樽限定Tシャツ レトロオートミール(M.L)',
  ];
  const data = populate([], [
    report(branch, '2026-12-11', 'restock-announced', posted),
    report(branch, '2026-12-05', 'sold-out-reported', [
      'シマエナガな OTARUのおみやげキーホルダー ハチワレ', '小樽限定 レトロ看板なスマホに貼れるステッカー うさぎ',
      '小樽限定 Tシャツ レトロ オートミールM',
    ]),
  ]);
  try {
    const all = data.db.prepare('SELECT * FROM latest_announcements').all();
    assert.equal(all.length, 10);
    assert.ok(all.every(row => row.status === 'restock-announced' && posted.includes(row.raw_name)));
    assert.equal(all.filter(row => row.variant === 'オートミールM').length, 1);
    const variants = data.byStore.get(branch).flatMap(r => r.record.variants);
    assert.deepEqual(variants.filter(v => v.events.length === 2).map(v => v.name).sort(), ['ハチワレ', 'うさぎ', 'オートミールM'].sort());
    assert.ok(variants.every(v => v.events[0].status === 'restock-announced'));
    assert.equal(createIdentifier([], [])(branch, '小樽限定 レトロなマスコット（うさぎ・古本屋）').variants, undefined);
  } finally { data.db.close(); }
});

test('selecting a character only uses announcements for that character', () => {
  const target = searchedCharacter('ウサギ　ラバーストラップ');
  assert.equal(target, 'うさぎ');
  assert.equal(searchedCharacter('ちいかわ焼き ハチワレ'), 'ハチワレ');
  assert.equal(searchedCharacter('ちいかわクリニック'), '');
  for (const label of ['ちいかわベビーカステラ', 'シーサーのおみやげやさん', 'まじかるちいかわストア']) {
    assert.equal(searchedCharacter(label), '');
    assert.equal(searchedCharacter(label + ' モモンガ'), 'モモンガ');
  }
  assert.deepEqual(namedCharacters('ちいかわクリニック 歯なみんなのマスコット（ラッコ）'), ['ラッコ']);
  assert.deepEqual(namedCharacters('ミニ絵馬根付け（縁結び 古本屋）'), ['古本屋']);
  assert.ok(matchHistory('和装なうさぎ', target));
  assert.ok(!matchHistory('古本屋', target));
  assert.ok(matchHistory('牛さんうさぎ', ''));
});

test('the Kyoto aliases do not change unknown flavours, sizes and designs', () => {
  const id = createIdentifier([], []);
  const key = raw => id('mogumogu-fushimi', raw).key;
  assert.equal(key('きゅーぶかすてら 抹茶'), key('きゅーぶかすてら（抹茶）'));
  assert.notEqual(key('きゅーぶかすてら 抹茶'), key('きゅーぶかすてら（プレーン）'));
  assert.equal(key('伏見店限定 舞妓さんなみんなの4枚セット ステッカー'), key('舞妓さんなみんなの4枚セットステッカー'));
  assert.notEqual(key('Tシャツ（M）'), key('Tシャツ（L）'));
  assert.notEqual(key('トートバッグ 舞妓さんなみんな'), key('伏見稲荷 トートバッグ 舞妓なみんなブルーONE'));
  assert.equal(id('mogumogu-fushimi', '和装なみんなマスコット ハチワレ').variant, 'ハチワレ');
  assert.equal(key('ミニ絵馬根付け（健康 ちいかわ）'), id(branch, 'ミニ絵馬根付け 健康 ちいかわ').key);
  assert.equal(key('小風呂敷（みんなもぐもぐ）'), id(branch, '小風呂敷(みんなもぐもぐ)').key);
  assert.notEqual(key('小風呂敷（あんみつ）'), id(branch, '小風呂敷(みんなもぐもぐ)').key);
  assert.notEqual(key('小風呂敷（あんみつ）'), id('mogumogu-kamakura', '小風呂敷(あんみつ)').key);
  assert.equal(key('湯呑み（どんぐり）'), id(other, '湯呑み（どんぐり）').key);
});

test('definite restock, plan and sold-out notice retain distinct wording', () => {
  const label = announcementWording => stockStatusLabel({status: 'restock-announced', announcementWording});
  const plan = { status: 'restock-announced', announcementWording: '再入荷予定', restockDate: '2026-12-19' };
  assert.equal(latestStatusLabel(plan, '2026-12-19'), '再入荷予定');
  assert.equal(latestStatusLabel(plan, '2026-12-20'), '予定日経過・入荷未確認');
  assert.equal(stockStatusLabel(plan), '再入荷予定');
  assert.equal(latestStatusLabel({ ...plan, announcementWording: '再入荷いたします' }, '2026-12-20'), '再入荷');
  assert.equal(label('再入荷予定'), '再入荷予定');
  assert.equal(label('再入荷いたします'), '再入荷');
  assert.equal(label(), '再入荷の告知');
  assert.equal(stockStatusLabel({status: 'sold-out-reported'}), '品切れ告知');
});

test('foods and goods in the same range stay searchable separately', () => {
  assert.equal(categoryFor('ちいかわ焼き 保冷ランチバッグ'), 'バッグ');
  assert.equal(categoryFor('ベビーカステラになっちゃったマスコット'), 'マスコット');
  assert.equal(categoryFor('ちいかわ焼き ハチワレ（クリーム）'), 'お菓子');
  assert.equal(categoryFor('ユニセックス ボクサーパンツ'), '衣類');
  for (const name of ['金平糖 ふじ', 'ちいかわミルクチョコクランチ', 'ちいかわ焼き くりまんじゅう（栗あん）'])
    assert.equal(categoryFor(name), 'お菓子');
  for (const name of ['はちみつ', 'はちみつ入りブルーベリーシロップ', '抹茶バター', 'ちいかわのお子様ランチ'])
    assert.equal(categoryFor(name), '食品');
  for (const name of ['足袋ソックス', 'ニットカーディガン']) assert.equal(categoryFor(name), '衣類');
});

test('each release has a specific shop and source. Shared groups never include a temporary venue', () => {
  const directory = new Map(shops.map(shop => [shop.id, shop]));
  for (const collection of storeCollections) {
    assert.match(collection.source, /^https:\/\//);
    assert.ok(collection.rows.length && collection.stores.length);
    if (collection.scope === 'exclusive') assert.equal(collection.stores.length, 1);
    for (const id of collection.stores) {
      assert.ok(directory.get(id)?.visit, id);
      assert.ok(!directory.get(id).temporary, id);
    }
    for (const [name, price] of collection.rows) assert.ok(name.trim() && Number.isInteger(price) && price > 0, name);
  }
  const decemberRelease = storeCollections.find(c => c.rows.some(([n]) => n === 'ちいプラ ちいかわと自転車'));
  assert.equal(decemberRelease.release, '2026-12-25');
  assert.equal(decemberRelease.stores.length, 16);
  assert.ok(!decemberRelease.stores.includes('chiikawa-bakery-mini'));
  const shisa = storeCollections.filter(c => c.family === 'shisa' && c.series.includes('コラボ'));
  assert.deepEqual(shisa.map(c => [c.stores[0], c.release, c.rows.length]), [
    ['shisa-omiyage', '2026-08-07', 5], ['shisa-omiyage', '2026-07-28', 2],
    ['shisa-omiyage-naha', '2026-08-12', 5], ['shisa-omiyage-naha', '2026-08-12', 2],
  ]);
});

test('all shops, sources and notices can be read from a single snapshot without copying raw X material', () => {
  const data = populate([], stock.reports, storeNews);
  try {
    assert.equal(data.db.prepare('SELECT count(*) n FROM shops WHERE has_guide=1').get().n, shops.filter(s => s.visit).length);
    assert.equal(data.db.prepare('SELECT count(*) n FROM shop_sources').get().n, shops.flatMap(s => s.handles ?? []).length);
    assert.equal(data.db.prepare('SELECT count(*) n FROM notices').get().n, storeNews.length);
    assert.deepEqual(data.db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.ok(data.noticesByStore.get('chiikawa-land-umeda').some(n => n.url.endsWith('2133524530635399204') && n.title.includes('並んでいる方')));
    assert.ok(data.noticesByStore.get('chiikawa-land-sapporo').some(n => n.announcedAt?.startsWith('2026-12-20T12:55:24')));
    assert.equal(data.noticesByStore.get('chiikawa-land-harajuku').find(n => n.tag === '配布開始日').date, '2027-01-02');
    assert.equal(data.noticesByStore.get('chiikawa-land-shinjuku').find(n => n.tag === '配布開始日').date, '2027-01-03');
  } finally { data.db.close(); }
  for (const row of stock.storeNotices) {
    assert.deepEqual(Object.keys(row).sort(), ['announcedAt', 'kind', 'sourceUrl', 'storeId']);
    const id = BigInt(row.sourceUrl.split('/').pop());
    assert.equal(Math.floor(Date.parse(row.announcedAt) / 1000), Math.floor(Number((id >> 22n) + 1288834974657n) / 1000));
  }
});
