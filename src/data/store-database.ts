import { DatabaseSync } from 'node:sqlite';
import type { StockProductEvent, StockReport } from './stock-reports';
import type { ImageMetadata } from 'astro';
import type { ShopItem } from './shops';

export type StoreNotice = {
  date: string;
  tag: string;
  title: string;
  text: string;
  url: string;
  announcedAt?: string;
  showUntil?: string;
};
export interface Listing {
  storeId: string;
  name: string;
  family: string;
  source: string;
  series?: string;
  scope?: 'exclusive' | 'shared' | 'listed';
  price?: number;
  detail?: string;
  release?: string;
  onlinePrice?: boolean;
  onlineRelease?: boolean;
  illustration?: { src: ImageMetadata; alt: string };
}
export type ProductLine = { name: string; key: string; variant?: string; variants?: string[]; previousKey?: string; previousShared?: string };
export interface StoreRecord {
  storeId: string;
  storeName: string;
  listings: Listing[];
  variants: { name?: string; events: StockProductEvent[]; raw: string }[];
}
export interface StockItem {
  id: string;
  name: string;
  aliases: string[];
  previousIds: string[];
  stores: StoreRecord[];
}

export function itemId(key: string) {
  let value = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    value ^= key.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return 'i-' + (value >>> 0).toString(36);
}

type Inputs = {
  stores: ShopItem[];
  reports: StockReport[];
  listings: Listing[];
  notices: (StoreNotice & { storeId: string })[];
  identify: (storeId: string, name: string) => ProductLine;
};

/** Build-time only. Both directions of the catalogue are projections of the same joins. */
export function buildStoreDatabase({ stores, reports, listings, notices, identify }: Inputs) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec(
    'CREATE TABLE shops (id TEXT PRIMARY KEY, name TEXT NOT NULL, permanent INTEGER NOT NULL, has_guide INTEGER NOT NULL,' +
    ' brand TEXT, area TEXT, prefecture TEXT, place TEXT, address TEXT, opening_hours TEXT, official_url TEXT, checked_on TEXT);' +
    'CREATE TABLE shop_sources (shop_id TEXT REFERENCES shops, account TEXT COLLATE NOCASE, PRIMARY KEY(shop_id,account));' +
    'CREATE TABLE products (id TEXT PRIMARY KEY, name TEXT NOT NULL);' +
    'CREATE TABLE shop_products (shop_id TEXT REFERENCES shops, product_id TEXT REFERENCES products,' +
    ' PRIMARY KEY(shop_id, product_id));' +
    'CREATE TABLE listings (shop_id TEXT, product_id TEXT, name TEXT, price_yen INTEGER CHECK(price_yen>0),' +
    ' release_date TEXT, online_price INTEGER, online_release INTEGER, scope TEXT, series TEXT, detail TEXT, source_url TEXT NOT NULL,' +
    ' PRIMARY KEY(shop_id,name), FOREIGN KEY(shop_id,product_id) REFERENCES shop_products);' +
    'CREATE TABLE reports (shop_id TEXT REFERENCES shops, id TEXT, reported_at TEXT NOT NULL, status TEXT NOT NULL,' +
    ' wording TEXT, restock_date TEXT, source_url TEXT NOT NULL, source_label TEXT, note TEXT, PRIMARY KEY(shop_id,id));' +
    'CREATE TABLE report_products (shop_id TEXT, product_id TEXT, report_id TEXT, variant TEXT, raw_name TEXT NOT NULL,' +
    ' PRIMARY KEY(shop_id,product_id,report_id,variant), FOREIGN KEY(shop_id,product_id) REFERENCES shop_products,' +
    ' FOREIGN KEY(shop_id,report_id) REFERENCES reports);' +
    'CREATE TABLE notices (shop_id TEXT REFERENCES shops, day TEXT, announced_at TEXT, tag TEXT, title TEXT, body TEXT, ' +
    ' source_url TEXT, show_until TEXT, PRIMARY KEY(shop_id,source_url,title));' +
    'CREATE INDEX shops_by_product ON shop_products(product_id,shop_id);' +
    'CREATE INDEX reports_by_date ON reports(shop_id,reported_at DESC);' +
    'CREATE INDEX notices_by_date ON notices(shop_id,day DESC,announced_at DESC);' +
    // Dates and wording are evidence of a post. A row without a report retains null for every status field.
    'CREATE VIEW latest_announcements AS WITH ranked AS (' +
    ' SELECT rp.product_id, rp.variant, rp.raw_name, r.*,' +
    ' row_number() OVER (PARTITION BY rp.shop_id,rp.product_id,rp.variant ORDER BY r.reported_at DESC,r.id DESC) AS n' +
    ' FROM report_products rp JOIN reports r ON r.shop_id=rp.shop_id AND r.id=rp.report_id)' +
    ' SELECT sp.shop_id, s.name AS shop_name, sp.product_id, p.name AS product_name, r.variant, r.raw_name,' +
    ' r.status, r.reported_at, r.wording, r.restock_date, r.source_url FROM shop_products sp' +
    ' JOIN shops s ON s.id=sp.shop_id JOIN products p ON p.id=sp.product_id' +
    ' LEFT JOIN ranked r ON r.product_id=sp.product_id AND r.shop_id=sp.shop_id AND r.n=1;'
  );
  const addShop = db.prepare('INSERT INTO shops VALUES(?,?,?,?,?,?,?,?,?,?,?,?)');
  const addSource = db.prepare('INSERT INTO shop_sources VALUES(?,?)');
  const addItem = db.prepare('INSERT INTO products VALUES(?,?)');
  const attach = db.prepare('INSERT OR IGNORE INTO shop_products VALUES(?,?)');
  const addListing = db.prepare('INSERT INTO listings VALUES(?,?,?,?,?,?,?,?,?,?,?)');
  const addReport = db.prepare('INSERT INTO reports VALUES(?,?,?,?,?,?,?,?,?)');
  const addEvent = db.prepare('INSERT OR IGNORE INTO report_products VALUES(?,?,?,?,?)');
  const addNotice = db.prepare('INSERT INTO notices VALUES(?,?,?,?,?,?,?,?)');
  const items = new Map<string, StockItem>();
  const keys = new Map<string, string>();
  const previous = new Map<string, Set<string>>();
  const listingByName = new Map<string, Listing>();
  const guides = new Set(stores.filter(shop => shop.visit && !shop.temporary).map(shop => shop.id));
  const locations = new Set(stores.map(shop => shop.id));
  const ensure = (storeId: string, raw: string) => {
    const line = identify(storeId, raw);
    const id = itemId(line.key);
    let item = items.get(id);
    if (!item) {
      item = { id, name: line.name, aliases: [], previousIds: [], stores: [] };
      items.set(id, item);
      keys.set(id, line.key);
      addItem.run(id, item.name);
    } else if (keys.get(id) !== line.key) throw new Error('Stock item ID collision: ' + id);
    if (!item.aliases.includes(raw)) item.aliases.push(raw);
    for (const prior of [line.previousKey, line.previousShared]) {
      if (!prior || prior === line.key) continue;
      const oldId = itemId(prior);
      if (!previous.has(oldId)) previous.set(oldId, new Set());
      previous.get(oldId)!.add(id);
    }
    attach.run(storeId, id);
    return { id, variants: line.variants ?? [line.variant ?? ''] };
  };
  db.exec('BEGIN');
  for (const store of stores) {
    addShop.run(store.id, store.name, Number(!store.temporary), Number(guides.has(store.id)),
      store.brand, store.area, store.prefecture, store.place, store.visit?.address ?? null, store.openingHours ?? null,
      store.officialUrl ?? null, store.visit?.checkedAt ?? null);
    for (const account of store.handles ?? []) addSource.run(store.id, account);
  }
  for (const row of listings) {
    if (!guides.has(row.storeId) || !row.name.trim() || !row.source.startsWith('https://')
      || (row.price != null && !Number.isSafeInteger(row.price))) throw new Error('Invalid listing: ' + row.storeId + ' ' + row.name);
    const { id } = ensure(row.storeId, row.name);
    listingByName.set(row.storeId + '/' + row.name, row);
    addListing.run(row.storeId, id, row.name, row.price ?? null, row.release ?? null,
      Number(!!row.onlinePrice), Number(!!row.onlineRelease), row.scope ?? null, row.series ?? null, row.detail ?? null, row.source);
  }
  for (const report of reports) {
    const { storeId, id } = report;
    // A temporary venue keeps its own identifier, even in the same shopping centre.
    if (!locations.has(storeId)) {
      addShop.run(storeId, report.storeName, 0, 0, null, report.region ?? null, null, null, null, null, null, null);
      locations.add(storeId);
    }
    addReport.run(storeId, id, report.reportedAt, report.status, report.announcementWording ?? null,
      report.restockDate ?? null, report.sourceUrl, report.sourceLabel, report.note);
    for (const raw of report.products) {
      const line = ensure(storeId, raw);
      for (const variant of line.variants) addEvent.run(storeId, line.id, id, variant, raw);
    }
  }
  for (const n of notices) {
    if (!guides.has(n.storeId) || !n.url.startsWith('https://') || !/^\d{4}-\d{2}-\d{2}$/.test(n.date)
      || (n.announcedAt && n.announcedAt.slice(0, 10) !== n.date)) throw new Error('Invalid notice: ' + n.url);
    addNotice.run(n.storeId, n.date, n.announcedAt ?? null, n.tag, n.title, n.text, n.url, n.showUntil ?? null);
  }
  db.exec('COMMIT');

  // Keep pre-migration bookmarks only when the old identity has a unique successor.
  for (const [oldId, ids] of previous) {
    if (!items.has(oldId) && ids.size === 1) items.get([...ids][0])!.previousIds.push(oldId);
  }
  const records = new Map<string, StoreRecord>();
  const byStore = new Map<string, { item: StockItem; record: StoreRecord }[]>();
  for (const row of db.prepare('SELECT sp.shop_id, sp.product_id, s.name FROM shop_products sp JOIN shops s ON s.id=sp.shop_id').all()) {
    const storeId = String(row.shop_id);
    const item = items.get(String(row.product_id))!;
    const record: StoreRecord = { storeId, storeName: String(row.name), listings: [], variants: [] };
    item.stores.push(record);
    records.set(storeId + '/' + item.id, record);
    if (!byStore.has(storeId)) byStore.set(storeId, []);
    byStore.get(storeId)!.push({ item, record });
  }
  for (const row of db.prepare('SELECT shop_id,product_id,name FROM listings ORDER BY release_date DESC').all()) {
    const record = records.get(row.shop_id + '/' + row.product_id)!;
    record.listings.push(listingByName.get(row.shop_id + '/' + row.name)!);
  }
  const history = db.prepare(
    'SELECT r.*,p.product_id,p.variant,p.raw_name FROM report_products p ' +
    'JOIN reports r ON r.shop_id=p.shop_id AND r.id=p.report_id ORDER BY r.reported_at DESC, r.id DESC'
  );
  for (const row of history.all()) {
    const record = records.get(row.shop_id + '/' + row.product_id)!;
    const name = row.variant ? String(row.variant) : undefined;
    let variant = record.variants.find(v => v.name === name);
    if (!variant) {
      variant = { name, raw: String(row.raw_name), events: [] };
      record.variants.push(variant);
    }
    variant.events.push({
      reportId: String(row.id), reportedAt: String(row.reported_at), status: row.status as StockProductEvent['status'],
      announcementWording: (row.wording ?? undefined) as StockProductEvent['announcementWording'],
      restockDate: row.restock_date ? String(row.restock_date) : undefined, note: String(row.note),
      sourceUrl: String(row.source_url), sourceLabel: String(row.source_label),
    });
  }
  const noticesByStore = new Map<string, StoreNotice[]>();
  for (const row of db.prepare('SELECT * FROM notices ORDER BY shop_id,day DESC,announced_at DESC').all()) {
    const storeId = String(row.shop_id);
    if (!noticesByStore.has(storeId)) noticesByStore.set(storeId, []);
    noticesByStore.get(storeId)!.push({
      date: String(row.day), tag: String(row.tag), title: String(row.title), text: String(row.body), url: String(row.source_url),
      announcedAt: row.announced_at ? String(row.announced_at) : undefined, showUntil: row.show_until ? String(row.show_until) : undefined,
    });
  }
  return { db, items, byStore, noticesByStore };
}
