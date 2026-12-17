
import { fushimiAdditionalGoods, fushimiCollections, fushimiStockVariants } from './mogumogu-fushimi-goods';
import { stockProducts, type StockProductEvent } from './stock-reports';

// Names are joined only when their spelling matches after width/space normalization,
// or an explicit product-variant mapping says they belong to the same line.
const normalize = (value: string) => value.normalize('NFKC').replace(/\s+/gu, '').toLowerCase();
const variantNames = new Map(fushimiStockVariants.map(item => [normalize(item.reportName), item]));
const lineFor = (name: string) => {
  const explicit = variantNames.get(normalize(name));
  if (explicit) return { name: explicit.product, variant: explicit.variant };
  const daruma = name.match(/^伏見店限定\s*稲荷だるまぬいぐるみ[（(]([^）)]+)[）)]$/u);
  if (daruma) return { name: '伏見店限定 稲荷だるまぬいぐるみ', variant: daruma[1] };
  return { name, variant: undefined };
};
// Cross-store merging requires an explicitly shared catalog line. Unverified
// same-name products remain separate, especially branch-exclusive products.
const sharedLines = new Set([
  ...fushimiCollections.flatMap(collection => collection.shared.map(row => normalize(row[0]))),
  ...fushimiAdditionalGoods.filter(product => product.scope === 'shared').map(product => normalize(product.name)),
]);
const itemKey = (name: string, storeId: string) => {
  const canonical = normalize(lineFor(name).name);
  return sharedLines.has(canonical) && storeId.startsWith('mogumogu-') ? canonical : canonical + '\u0000' + storeId;
};
const itemId = (key: string) => {
  let value = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    value ^= key.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return 'i-' + (value >>> 0).toString(36);
};
export interface ItemStoreRecord {
  storeId: string;
  storeName: string;
  catalogListed: boolean;
  variants: { name?: string; events: StockProductEvent[] }[];
}
export interface StockItem {
  id: string;
  name: string;
  aliases: string[];
  stores: ItemStoreRecord[];
}
const grouped = new Map<string, StockItem>();
const ensureItem = (raw: string, storeId: string) => {
  const line = lineFor(raw);
  const key = itemKey(raw, storeId);
  let item = grouped.get(key);
  if (!item) {
    item = { id: itemId(key), name: line.name, aliases: [], stores: [] };
    grouped.set(key, item);
  }
  if (!item.aliases.includes(raw)) item.aliases.push(raw);
  return { item, variant: line.variant };
};
const ensureStore = (item: StockItem, storeId: string, storeName: string) => {
  let entry = item.stores.find(store => store.storeId === storeId);
  if (!entry) {
    entry = { storeId, storeName, catalogListed: false, variants: [] };
    item.stores.push(entry);
  }
  return entry;
};
const fushimiCatalog = [
  ...fushimiCollections.flatMap(collection => [...collection.exclusive, ...collection.shared].map(row => row[0])),
  ...fushimiAdditionalGoods.map(product => product.name),
];
for (const name of fushimiCatalog) {
  const { item } = ensureItem(name, 'mogumogu-fushimi');
  ensureStore(item, 'mogumogu-fushimi', 'もぐもぐ本舗 京都伏見店').catalogListed = true;
}
for (const product of stockProducts) {
  const { item, variant } = ensureItem(product.name, product.storeId);
  const store = ensureStore(item, product.storeId, product.storeName);
  let entry = store.variants.find(record => record.name === variant);
  if (!entry) { entry = { name: variant, events: [] }; store.variants.push(entry); }
  for (const event of product.events) {
    if (!entry.events.some(existing => existing.reportId === event.reportId)) entry.events.push(event);
  }
  entry.events.sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
}
export const stockItems = [...grouped.values()].sort((a, b) => a.name.localeCompare(b.name, 'ja'));
if (new Set(stockItems.map(item => item.id)).size !== stockItems.length) throw new Error('Stock item ID collision');
export const getStockItemPath = (name: string, storeId: string) => '/stock/items/' + itemId(itemKey(name, storeId)) + '/';

