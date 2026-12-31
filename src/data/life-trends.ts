import { stockReports, stockStores } from './stock-reports';
import source from './stock-reports.json';
import { storeNews } from './store-news';
import { shopIndex, getStockStorePath } from './shops';
import { productReports } from './life-catalog';
import { namedCharacters } from './store-stock-display';
import { productChanges, ticketStops, type Post } from './life-stats';

export function makeTrends() {
  const { pairs, charactersByReport } = productChanges(productReports, namedCharacters);
  const posts: Post[] = stockReports.map(r => ({
    id:r.id, shop: r.storeId, at: r.reportedAt, status: r.status,
    characters: [...charactersByReport.get(r.id) ?? []], source:r.sourceUrl,
  }));
  const approved = new Set(storeNews.filter(n => n.tag === '当日限り').map(n => n.url));
  const stops = ticketStops(source.storeNotices.filter(row => approved.has(row.sourceUrl)));
  const stores = new Map(stockStores.map(s => [s.id, s.name]));
  for (const row of stops) stores.set(row.shop, shopIndex.get(row.shop)!.name);
  const shops = [...stores].map(([id,name]) => ({id, name, href:getStockStorePath(id)}));
  return {posts, pairs, stops, shops};
}
export type Trends = ReturnType<typeof makeTrends>;
