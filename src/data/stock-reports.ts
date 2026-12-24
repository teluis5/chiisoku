import { shopIndex } from './shops.ts';
import stockData from './stock-reports.json' with { type: 'json' };

export type StockStatus = 'restock-announced' | 'restock-confirmed' | 'sold-out-reported';

export interface StockReport {
  id: string;
  status: StockStatus;
  /** 公式文面の区別。告知時点の表現であり、入荷実績を確定するものではない。 */
  announcementWording?: '再入荷いたします' | '再入荷予定';
  reportedAt: string;
  restockDate?: string;
  storeId: string;
  storeName: string;
  region: string;
  products: string[];
  note: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface StockStoreSummary {
  id: string;
  name: string;
  region: string;
  reportCount: number;
  productCount: number;
  restockCount: number;
  soldOutCount: number;
  latestReportedAt: string;
}

export interface StockProductEvent {
  reportId: string;
  status: StockStatus;
  /** 公式文面の区別。告知時点の表現であり、入荷実績を確定するものではない。 */
  announcementWording?: '再入荷いたします' | '再入荷予定';
  reportedAt: string;
  restockDate?: string;
  note: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface StockAvailabilityRecord {
  from: StockProductEvent;
  to?: StockProductEvent;
}

export interface StockProductHistory {
  id: string;
  storeId: string;
  storeName: string;
  region: string;
  name: string;
  events: StockProductEvent[];
  availabilityRecords: StockAvailabilityRecord[];
  firstReportedAt: string;
  latestReportedAt: string;
}

export interface ClinicInventoryReport {
  reportedAt: string;
  timing: string;
  edition: string;
  sourceUrl: string;
  soldOutProducts: string[];
  partial?: boolean;
}

const source = stockData as {
  updatedAt: string;
  reports: StockReport[];
  clinicInventory?: Record<string, ClinicInventoryReport>;
  clinicInventoryHistory?: Record<string, ClinicInventoryReport[]>;
};

export const clinicInventoryReports = source.clinicInventory ?? {};
export const clinicInventoryHistory = source.clinicInventoryHistory ?? {};

export const stockUpdatedAt = source.updatedAt;
// A clinic event and a permanent shop in the same city have independent boards.
// Read both the latest and previous boards; an absent mark never means in stock.
const reports = [...source.reports];
const seenBoards = new Set(reports.map(r => r.storeId + '/' + r.sourceUrl));
for (const id of new Set([...Object.keys(clinicInventoryHistory), ...Object.keys(clinicInventoryReports)])) {
  const shop = shopIndex.get(id);
  if (shop?.brand !== 'ちいかわらんど') continue;
  for (const board of [clinicInventoryReports[id], ...clinicInventoryHistory[id] ?? []]) {
    if (!board?.soldOutProducts.length || seenBoards.has(id + '/' + board.sourceUrl)) continue;
    seenBoards.add(id + '/' + board.sourceUrl);
    const report: StockReport = {
      id: id + '-clinic-' + board.sourceUrl.split('/').pop(), storeId: id, storeName: shop.name, region: shop.area,
      products: board.soldOutProducts.map(name => 'ちいかわクリニック ' + name),
      reportedAt: board.reportedAt, status: 'sold-out-reported', sourceUrl: board.sourceUrl, sourceLabel: 'ちいかわらんど 公式X',
      note: 'クリニックの在庫表に品切れの表示' + (board.timing ? '（' + board.timing + '）' : '') + '。'
        + (board.partial ? '画像で確認できた商品のみ掲載。' : ''),
    };
    reports.push(report);
  }
}

export const stockReports = reports.sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));

export const stockStores: StockStoreSummary[] = Array.from(
  stockReports.reduce((stores, report) => {
    const store = stores.get(report.storeId) ?? {
      id: report.storeId,
      name: report.storeName,
      region: report.region,
      reports: [] as StockReport[],
    };
    store.reports.push(report);
    stores.set(report.storeId, store);
    return stores;
  }, new Map<string, { id: string; name: string; region: string; reports: StockReport[] }>()),
).map(([id, store]) => ({
  id,
  name: store.name,
  region: store.region,
  reportCount: store.reports.length,
  productCount: new Set(store.reports.flatMap((report) => report.products)).size,
  restockCount: store.reports.filter((report) => report.status !== 'sold-out-reported').length,
  soldOutCount: store.reports.filter((report) => report.status === 'sold-out-reported').length,
  latestReportedAt: store.reports.reduce((latest, report) => report.reportedAt > latest ? report.reportedAt : latest, ''),
})).sort((a, b) => a.name.localeCompare(b.name, 'ja'));

export function getStockReportsForStore(storeId: string): StockReport[] {
  return stockReports.filter((report) => report.storeId === storeId);
}

export function normalizeProductName(name: string): string {
  return name.normalize('NFKC').replace(/\s+/gu, ' ').trim();
}

export function productRouteId(storeId: string, productName: string): string {
  const value = `${storeId}\u0000${normalizeProductName(productName)}`;
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `p-${(hash >>> 0).toString(36)}`;
}

function buildAvailabilityRecords(events: StockProductEvent[]): StockAvailabilityRecord[] {
  const records: StockAvailabilityRecord[] = [];
  let open: StockProductEvent | undefined;
  for (const event of events) {
    if (event.status === 'restock-confirmed') open = event;
    if (event.status === 'sold-out-reported' && open) {
      records.push({ from: open, to: event });
      open = undefined;
    }
  }
  if (open) records.push({ from: open });
  return records;
}

const productGroups = stockReports.reduce((groups, report) => {
  for (const name of report.products) {
    const normalizedName = normalizeProductName(name);
    const key = `${report.storeId}\u0000${normalizedName}`;
    const group = groups.get(key) ?? {
      id: productRouteId(report.storeId, normalizedName),
      storeId: report.storeId,
      storeName: report.storeName,
      region: report.region,
      name,
      events: [] as StockProductEvent[],
    };
    group.events.push({
      reportId: report.id,
      status: report.status,
      announcementWording: report.announcementWording,
      reportedAt: report.reportedAt,
      restockDate: report.restockDate,
      note: report.note,
      sourceLabel: report.sourceLabel,
      sourceUrl: report.sourceUrl,
    });
    groups.set(key, group);
  }
  return groups;
}, new Map<string, { id: string; storeId: string; storeName: string; region: string; name: string; events: StockProductEvent[] }>());

export const stockProducts: StockProductHistory[] = Array.from(productGroups.values())
  .map((product) => {
    const events = product.events.sort((a, b) => a.reportedAt.localeCompare(b.reportedAt));
    return {
      ...product,
      events,
      availabilityRecords: buildAvailabilityRecords(events),
      firstReportedAt: events[0].reportedAt,
      latestReportedAt: events[events.length - 1].reportedAt,
    };
  })
  .sort((a, b) => b.latestReportedAt.localeCompare(a.latestReportedAt) || a.name.localeCompare(b.name, 'ja'));

export function getStockProductsForStore(storeId: string): StockProductHistory[] {
  return stockProducts.filter((product) => product.storeId === storeId);
}

export function getStockStatusLabel(status: StockStatus, wording?: StockReport['announcementWording']): string {
  if (status === 'restock-announced' && wording === '再入荷いたします') return '再入荷の告知';
  if (status === 'restock-announced' && wording === '再入荷予定') return '再入荷予定の告知';
  if (status === 'restock-announced') return '再入荷の告知';
  if (status === 'restock-confirmed') return '再入荷を確認';
  return '品切れ報告';
}
