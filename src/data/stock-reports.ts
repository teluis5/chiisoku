import stockData from './stock-reports.json';

export type StockStatus = 'restock-announced' | 'sold-out-reported';

export interface StockReport {
  id: string;
  status: StockStatus;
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

const source = stockData as { updatedAt: string; reports: StockReport[] };

export const stockUpdatedAt = source.updatedAt;
export const stockReports = [...source.reports].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));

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
  restockCount: store.reports.filter((report) => report.status === 'restock-announced').length,
  soldOutCount: store.reports.filter((report) => report.status === 'sold-out-reported').length,
  latestReportedAt: store.reports.reduce((latest, report) => report.reportedAt > latest ? report.reportedAt : latest, ''),
})).sort((a, b) => a.name.localeCompare(b.name, 'ja'));

export function getStockReportsForStore(storeId: string): StockReport[] {
  return stockReports.filter((report) => report.storeId === storeId);
}
