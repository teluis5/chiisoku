import { productReports } from '../data/life-catalog';
import { productLabel } from '../data/life-stats';
import { stockReports } from '../data/stock-reports';
import { getStockStorePath } from '../data/shops';
import { dayAfter } from '../data/life-dates';
import { japanDate } from '../data/event-title';

// The notification worker only consumes recent, published store notices.
export function GET() {
  const firstDay = dayAfter(japanDate(), -2);
  const current = new Set(productReports.map(item => item.id));
  const owners = new Map<string, string | null>();
  for (const item of productReports) for (const old of item.previousIds) {
    if (!current.has(old)) owners.set(old, owners.has(old) ? null : item.id);
  }
  const byReport = new Map<string, {id: string; aliases: string[]; name: string}[]>();
  for (const item of productReports) for (const store of item.stores) for (const variant of store.variants) {
    for (const post of variant.events) {
      if (post.status === 'sold-out-reported' || post.reportedAt.slice(0,10) < firstDay) continue;
      const entries = byReport.get(post.reportId) ?? [];
      entries.push({id: item.id, aliases: item.previousIds.filter(old => owners.get(old) === item.id),
        name: productLabel(item.name, variant.name)});
      byReport.set(post.reportId, entries);
    }
  }
  const reports = stockReports.filter(r => r.status !== 'sold-out-reported' && r.reportedAt.slice(0,10) >= firstDay)
    .map(({id, storeName, storeId, status, reportedAt, restockDate, products}) => ({
      id, storeName, storeId, status, reportedAt, restockDate, path: getStockStorePath(storeId),
      items: byReport.get(id) ?? [], first: products[0], count: products.length,
    }));
  return Response.json({version: 1, reports});
}
