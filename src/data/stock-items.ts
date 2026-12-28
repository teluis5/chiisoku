import { existsSync } from 'node:fs';
import { isAbsolute, relative } from 'node:path';
import { fushimiAdditionalGoods, fushimiCollections, fushimiStockVariants } from './mogumogu-fushimi-goods';
import { guideIllustration } from './store-illustrations';
import { getFushimiGoodsArt } from './mogumogu-fushimi-art';
import { stockReports as reports, productRouteId } from './stock-reports';
import { shopIndex, shops } from './shops';
import { storeNews } from './store-news';
import { storeCollections } from './store-assortments';
import { buildStoreDatabase, itemId, type Listing } from './store-database';
import { createIdentifier, normal } from './store-product-lines';
import { buildSoldOutSearch } from './mercari-search';
import stockData from './stock-reports.json';

const verifiedPrices: Record<string, [number, string]> = {
  '伏見店限定 伏見稲荷なぬいぐるみ（モモンガ）': [2530, 'chgs-0125'],
  '伏見店限定 伏見稲荷なぬいぐるみ（古本屋）': [2530, 'chgs-0129'],
  '伏見店限定 伏見稲荷なぬいぐるみ（うさぎ）': [2530, 'chgs-0006'],
  '伏見店限定 伏見稲荷なマスコット（ちいかわ）': [1760, 'chgs-0001'],
  '伏見店限定 伏見稲荷なマスコット（ハチワレ）': [1760, 'chgs-0002'],
  '伏見店限定 伏見稲荷なマスコット（うさぎ）': [1760, 'chgs-0003'],
  '伏見店限定 伏見稲荷なマスコット（モモンガ）': [1760, 'chgs-0130'],
  '伏見店限定 伏見稲荷なマスコット（ラッコ）': [1760, 'chgs-0133'],
  '伏見店限定 御朱印帳（ドジっ子舞妓さん）': [3300, 'cmf023'],
  '伏見店限定 6連アクリルチャーム（KYOTO）': [1540, 'chgs-0014'],
  '伏見店限定 マスキングテープ（FUSHIMIINARI）': [605, 'chgs-0007'],
  '伏見店限定 のれん（伏見稲荷なみんな）': [3850, 'cmf035'],
  'ガラス箸置き（古本屋）': [550, 'chgs-0088'],
  '伏見店限定 稲荷なみんなのフレークシール': [660, 'chgs-0116'],
  '伏見店限定 豆皿 伏見稲荷な3人': [990, 'cmf033'],
  '伏見店限定 ミニ巾着2個セット（FUSHIMIINARI）': [1320, 'chgs-0036'],
  '伏見店限定 ボールペン（舞妓さんなみんな）': [825, 'cmf048'],
  '伏見店限定 クリアファイル（FUSHIMIINARI）': [385, 'chgs-0010'],
  '手触りのいい手ぬぐい（オデ）': [1430, 'chgs-0220'],
  '箸 総柄 文様 藍': [1100, 'cmh037-01'],
  'アクリルコーム キーホルダー（ちいかわ）': [990, 'chgs-0227'],
  '湯呑み（どんぐり）': [1430, 'chgs-0107'],
  'ミニ提灯マグネット（きつね面）': [770, 'cmf002'],
  '不織布バッグ もぐもぐ': [880, 'cmh018'],
  '不織布バッグ きつね面': [880, 'cmf012'],
  'もぐもぐお守り（ちいかわ）': [935, 'chgs-0101'],
  'もぐもぐお守り（ハチワレ）': [935, 'chgs-0102'],
  'もぐもぐお守り（うさぎ）': [935, 'chgs-0103'],
  'もぐもぐお守り（モモンガ）': [935, 'chgs-0104'],
  'ミニ絵馬根付け（健康 ちいかわ）': [495, 'cmh002-01'],
  'ミニ絵馬根付け（交通安全 ハチワレ）': [495, 'cmh002-02'],
  'ミニ絵馬根付け（必勝 うさぎ）': [495, 'cmh002-03'],
  '伏見店限定 稲荷なみんなのパタパタメモ': [660, 'chgs-0115'],
  '伏見店限定 鈴付きアクリルキーホルダー（ちいかわ）': [770, 'chgs-0117'],
  '伏見店限定 鈴付きアクリルキーホルダー（うさぎ）': [770, 'chgs-0119'],
  '伏見店限定 鈴付きアクリルキーホルダー（モモンガ）': [770, 'chgs-0120'],
  '伏見店限定 鈴付きアクリルキーホルダー（くりまんじゅう）': [770, 'chgs-0121'],
  '伏見店限定 稲荷だるまぬいぐるみ（モモンガ）': [2420, 'chgs-0189'],
  '伏見店限定 稲荷だるまぬいぐるみ（シーサー）': [2420, 'chgs-0191'],
  '伏見店限定 稲荷だるまぬいぐるみ（古本屋）': [2420, 'chgs-0193'],
};

const fushimi = 'mogumogu-fushimi';
const sharedArt = new Map<string, Listing['illustration']>();
const listings: Listing[] = [];
for (const collection of fushimiCollections) {
  for (const scope of ['exclusive', 'shared'] as const) {
    for (const [name, price, detail, release, art] of collection[scope]) {
      const illustration = art ?? getFushimiGoodsArt(name);
      if (scope === 'shared') sharedArt.set(normal(name), illustration);
      listings.push({
        storeId: fushimi, name, scope, family: 'mogumogu', price, detail, illustration, series: collection.title,
        release: release ?? collection.date, source: collection.source,
      });
    }
  }
}
for (const row of fushimiAdditionalGoods) listings.push({ storeId: fushimi, family: 'mogumogu', ...row });
for (const collection of storeCollections) {
  for (const storeId of collection.stores) {
    if (collection.scope === 'exclusive' && collection.stores.length !== 1) throw new Error('Multiple stores for exclusive collection');
    for (const [name, price, detail] of collection.rows) {
      listings.push({
        storeId, name, price, detail, family: collection.family, series: collection.series,
        source: collection.source === 'https://chiikawa-info.jp/ck_land' || collection.family === 'magical'
          ? shopIndex.get(storeId)!.officialUrl! : collection.source,
        scope: collection.scope, release: collection.release,
        illustration: collection.family === 'mogumogu' && collection.scope === 'shared' ? sharedArt.get(normal(name)) : undefined,
      });
    }
  }
}
// The guide already has these products in branch reports. An online reference
// price is never evidence of a listing, price or stock at another shop.
const namedAtFushimi = new Set(reports.filter(r => r.storeId === fushimi).flatMap(r => r.products));
for (const [name, [price, sku]] of Object.entries(verifiedPrices)) {
  if (namedAtFushimi.has(name) && !listings.some(l => l.storeId === fushimi && normal(l.name) === normal(name))) {
    listings.push({
      storeId: fushimi, family: 'mogumogu', name, price, onlinePrice: true, source: 'https://chiikawamogumogu.shop/products/' + sku,
    });
  }
}

const identify = createIdentifier(listings, fushimiStockVariants);
const data = buildStoreDatabase({
  stores: shops, listings, reports, notices: storeNews, identify,
});
// An optional, private, read-only-analysis snapshot outside the published project.
// Normal site builds write only the rendered HTML, never a database under dist.
const destination = process.env.CHIISOKU_SHOP_DB_EXPORT;
if (destination && !existsSync(destination)) {
  const path = relative(process.cwd(), destination);
  if (!isAbsolute(destination) || !(isAbsolute(path) || path.startsWith('..\\') || path.startsWith('../'))
    || !destination.endsWith('.sqlite3')) throw new Error('Choose a private SQLite path outside the project');
  data.db.prepare('VACUUM INTO ?').run(destination);
}
data.db.close();

export const stockItems = [...data.items.values()].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
export const soldOutSearch = buildSoldOutSearch(stockItems, stockData);
export const getStockItemPath = (name: string, storeId: string) => '/stock/items/#' + itemId(identify(storeId, name).key);
// Direct old store-specific bookmarks to the same product and variant as the catalog.
export function legacyStockTargets(storeId: string) {
  const targets = new Map<string, { id: string; variants: string[] }>();
  for (const report of getStoreReports(storeId)) {
    for (const raw of report.products) {
      const line = identify(storeId, raw);
      const id = itemId(line.key);
      const oldId = productRouteId(storeId, raw);
      const existing = targets.get(oldId);
      if (existing && existing.id !== id) throw new Error('Ambiguous store bookmark ' + oldId);
      const target = { id, variants: line.variants ?? [line.variant ?? raw] };
      targets.set(oldId, target);
      // Merging a store-only item into a shared line can change its old i-… link too.
      for (const prior of [line.previousKey, line.previousShared]) {
        if (!prior) continue;
        const alias = itemId(prior);
        if (data.items.get(id)?.previousIds.includes(alias)) targets.set(alias, target);
      }
    }
  }
  return targets;
}
export const getStoreNotices = (storeId: string) => data.noticesByStore.get(storeId) ?? [];
export const getStoreReports = (storeId: string) => reports.filter(r => r.storeId === storeId)
  .sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));

export function getStoreGoods(storeId: string) {
  return (data.byStore.get(storeId) ?? []).map(({ item, record }) => {
    const row = record.listings[0] as Listing | undefined;
    const history = record.variants.map(v => ({ name: v.raw, variant: v.name, events: v.events, latest: v.events[0] }));
    const exclusive = storeId === fushimi && (/伏見店限定/.test(item.name)
      || ['ミニ提灯マグネット（きつね面）', '不織布バッグ きつね面'].includes(item.name));
    const scope = row?.scope === 'listed' ? undefined : row?.scope ?? (exclusive ? 'exclusive' : undefined);
    const variants = storeId === fushimi && item.name === '伏見店限定 稲荷だるまぬいぐるみ'
      ? history.map(h => ({ name: h.variant!, illustration: getFushimiGoodsArt(h.name) }))
      : undefined;
    return {
      ...row, id: item.id, name: item.name, scope, history, variants, storeCount: item.stores.length,
      detail: variants ? 'キャラクター別の告知を確認できます' : row?.detail,
      series: row?.series ?? (!row && history.length ? '公式告知に掲載' : undefined),
      illustration: row?.illustration ?? (storeId === fushimi ? getFushimiGoodsArt(row?.name ?? item.name) : undefined),
      tile: storeId !== fushimi && !row?.illustration ? guideIllustration(item.name) : undefined,
      source: row?.source, release: row?.release, price: row?.price,
    };
  }).sort((a, b) => (b.history[0]?.latest.reportedAt ?? '').localeCompare(a.history[0]?.latest.reportedAt ?? '')
    || (b.release ?? '').localeCompare(a.release ?? ''));
}
