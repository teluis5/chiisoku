import { getImage } from 'astro:assets';
import { stockItems, getStoreNotices } from './stock-items';
import { stockReports, stockStores, stockUpdatedAt } from './stock-reports';
import { plannedOutings } from './event-catalog';
import { namedCharacters, categoryFor, normalizeSearch } from './store-stock-display';
import { guideIllustration } from './store-illustrations';
import { shopIndex, getShopPath, getStockStorePath } from './shops';
import { getNavigatorEvents, storeTicketEvents } from './ticket-navigator';
import { buildVisitPlan } from './store-visit-schedule';
import { japanDate } from './event-title';
import type { ImageMetadata } from 'astro';

export function shopVisitPlans(today: string) {
  const events = getNavigatorEvents(today);
  const shops = [...shopIndex.values()].map(shop => {
    const visits = events.flatMap(event => {
      const special = storeTicketEvents.find(entry => entry.id === event.id)?.storeEntry;
      if (special ? special.shopId !== shop.id : event.id !== shop.visit?.eventId
        && (event.venue !== shop.name || (event.prefecture && event.prefecture !== shop.prefecture))) return [];
      return [{ ...event, scope: special?.scope, endTime: special?.endTime }];
    });
    const notices = getStoreNotices(shop.id).filter(row => row.tag === '当日限り');
    return {
      id: shop.id, name: shop.name, prefecture: shop.prefecture, place: shop.place, brand: shop.brand,
      path: getShopPath(shop.id) ?? '/events/?q=' + encodeURIComponent(shop.name) + '#venues',
      openedOn: shop.openedOn, endsOn: shop.endsOn,
      visit: buildVisitPlan(shop.id, visits, notices, today), archive: false,
      outing: true,
    };
  });
  const venues = stockStores.filter(store => !shopIndex.has(store.id)).map(store => {
    const event = plannedOutings.find(row => row.id === store.id);
    const visits = events.filter(row => row.id === store.id);
    return {
      id: store.id, name: store.name, prefecture: event?.prefecture ?? '', place: event?.place ?? store.region,
      brand: '', path: getStockStorePath(store.id), openedOn: event?.start, endsOn: event?.end,
      visit: buildVisitPlan(store.id, visits, getStoreNotices(store.id).filter(n => n.tag === '当日限り'), today),
      archive: !event?.start || !event.end || event.end < today, outing: Boolean(event),
    };
  });
  return [...shops, ...venues];
}

// Keep the shop, product and variant keys from the store database. Never infer a
// store's stock from the price list, another branch or a marketplace listing.
export const productReports = stockItems.map(item => ({
  id: item.id, name: item.name, previousIds: item.previousIds,
  stores: item.stores.map(store => ({
    id: store.storeId,
    variants: store.variants.map(variant => ({
      name: variant.name ?? variant.raw, events: variant.events,
    })),
  })),
}));

export async function makeCatalogue() {
  const images = new Map<string, Promise<string>>();
  function imageUrl(src: ImageMetadata, width: number) {
    const key = src.src + ':' + width;
    if (!images.has(key)) images.set(key, getImage({ src, width, format: 'webp' }).then(image => image.src));
    return images.get(key)!;
  }
  const stores = shopVisitPlans(japanDate());
  const items = await Promise.all(stockItems.map(async (item, index) => {
    const listings = item.stores.flatMap(store => store.listings);
    const art = listings.find(row => row.name === item.name && row.illustration)?.illustration;
    const tile = !art ? guideIllustration(item.name) : undefined;
    const image = art ? { src: await imageUrl(art.src, 180) }
      : tile ? { src: await imageUrl(tile.src, 720), x: tile.x, y: tile.y } : undefined;
    const series = [...new Set(listings.flatMap(row => row.series ? [row.series] : []))];
    if (!series.length && item.name.startsWith('ちいかわクリニック ')) series.push('ちいかわクリニック');
    const characters = namedCharacters([item.name, ...item.aliases, ...listings.map(row => row.detail)].filter(Boolean).join(' '));
    const shops = productReports[index].stores.map((store, i) => {
      const entries = item.stores[i].listings;
      const price = entries.filter(row => !row.onlinePrice && row.price).map(row => row.price!);
      return {
        id: store.id, exclusive: entries.some(row => row.scope === 'exclusive') || undefined,
        source: entries.find(row => !row.onlinePrice && !row.onlineRelease && row.source.startsWith('https://'))?.source,
        detail: entries.length === 1 && !entries[0].onlinePrice && !entries[0].onlineRelease ? entries[0].detail : undefined,
        price: price.length === entries.length && new Set(price).size === 1 ? price[0] : undefined,
        release: entries.filter(row => !row.onlineRelease && row.release).map(row => row.release!).sort()[0],
        reports: store.variants.map(variant => ({
          variant: variant.name, id: variant.events[0].reportId,
          older: variant.events.length > 1 ? variant.events.slice(1).map(entry => entry.reportId) : undefined,
        })),
      };
    });
    const latest = item.stores.flatMap(s => s.variants.map(v => v.events[0].reportedAt)).sort().at(-1);
    return {
      id: item.id, name: item.name, previous: item.previousIds, category: categoryFor(item.name),
      aliases: item.aliases.filter(name => normalizeSearch(name) !== normalizeSearch(item.name)),
      image, series, characters, shops, latest,
    };
  }));
  items.sort((a, b) => (b.latest ?? '').localeCompare(a.latest ?? ''));
  const reports = stockReports.map(({ id, storeId, reportedAt, status, restockDate, sourceUrl, products }) => ({
    id, storeId, reportedAt, status, restockDate, sourceUrl, count: products.length,
    first: products[0], path: getStockStorePath(storeId),
  }));
  return { items, stores, reports, updatedAt: stockUpdatedAt };
}

export type Catalogue = Awaited<ReturnType<typeof makeCatalogue>>;
export type Product = Catalogue['items'][number];
export type Shop = Catalogue['stores'][number];
export type ShopProduct = Product['shops'][number];
export type Report = Catalogue['reports'][number];
