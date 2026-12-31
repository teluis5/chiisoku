import { calendarEvents, plannedOutings } from './event-catalog';
import { getEventXTicketNotices } from './events';
import { japanDate } from './event-title';
import { dayAfter } from './life-dates';
import { news } from './news';
import { getNavigatorEvents, storeTicketEvents } from './ticket-navigator';
import { rowsFor } from './ticket-navigator-view';
import { storeNews } from './store-news';
import { stockItems } from './stock-items';
import { stockReports, stockStores, type StockStatus } from './stock-reports';
import { shopIndex, getStockStorePath } from './shops';

export type Change = {
  id: string; shop?: string; name: string; at: string; subject: string; href: string; source: string;
  status?: StockStatus; restockDate?: string;
};
export function makeActivity(today = japanDate()) {
  const start = dayAfter(today, -30);
  const until = dayAfter(today, 7);
  const navigator = getNavigatorEvents(today);
  const shops = [...shopIndex.values()];
  const byEvent = new Map(storeTicketEvents.filter(e => e.storeEntry).map(e => [e.id, e.storeEntry!.shopId]));
  const storeIds = new Set([...shopIndex.keys(), ...stockStores.map(s => s.id)]);
  const shopFor = (id: string, venue?: string, prefecture?: string) => byEvent.get(id)
    ?? shops.find(shop => shop.visit?.eventId === id)?.id
    ?? (storeIds.has(id) ? id : shops.find(shop => shop.name === venue && shop.prefecture === prefecture)?.id);
  const receptionDays = Array.from({length: 8}, (_, i) => {
    const day = dayAfter(today, i);
    const rows = rowsFor(navigator, {mode: 'reception', day, region: '', series: '', required: false, admission: 'all'}, today);
    const receptions = rows.map(({event, reception}) => {
      const {day: opens, at, label, visit, visitEnd, deadline, slot, note, conditional, lastReceptionDay, minutesBeforeEntry} = reception!;
      const shop = shopFor(event.id, event.venue, event.prefecture);
      return {
        id: event.id, shop, title: event.title, venue: event.venue, prefecture: event.prefecture,
        opens, at, label, visit, visitEnd, deadline, slot, note, conditional, lastReceptionDay, minutesBeforeEntry,
      };
    });
    return { day, receptions };
  });
  const calendar = calendarEvents.filter(e => e.end >= today).map(e => ({
    id: e.id, name: e.title, start: e.start, end: e.end, url: e.url,
    type: e.dateLabel ?? e.category, prefecture: e.prefecture, place: e.venueLabel, closed: e.closedDates,
  }));
  // Official in-store starts are separate from online releases and preorders.
  for (const item of stockItems) {
    const starts = new Set(item.stores.flatMap(store => store.listings.flatMap(listing =>
      !listing.onlineRelease && !listing.onlinePrice && listing.release && listing.release >= today ? [listing.release] : [])));
    for (const day of starts) calendar.push({
      id: item.id, name: item.name, start: day, end: day, url: '/stock/items/#' + item.id,
      type: '発売', prefecture: undefined, place: '店頭発売・取扱開始', closed: undefined,
    });
  }
  const outings = plannedOutings.map(({id, title, start, end, href}) => ({id, title, start, end, href}));
  const articles = news.filter(item => !item.noindex && item.date <= today)
    .map(item => ({
      id: item.slug, title: item.title, characters: item.characters, date: item.date,
      updated: item.updatedDate && item.updatedDate > item.date && item.updatedDate <= today ? item.updatedDate : item.date,
      url: '/news/' + item.slug + '/',
    })).sort((a,b) => b.updated.localeCompare(a.updated));
  const changes: Change[] = [
    ...stockReports.filter(post => post.reportedAt.slice(0,10) >= start).map(post => ({
      id: post.id, shop: post.storeId, name: post.storeName, at: post.reportedAt, status: post.status,
      restockDate: post.restockDate, subject: post.products[0] + (post.products.length > 1 ? ' ほか' + (post.products.length - 1) + '品' : ''),
      href: getStockStorePath(post.storeId), source: post.sourceUrl,
    })),
    ...storeNews.filter(n => n.announcedAt && n.date >= start).map(n => ({
      id: n.url, shop: n.storeId, name: shopIndex.get(n.storeId)?.name ?? '', at: n.announcedAt!,
      subject: n.title, href: getStockStorePath(n.storeId), source: n.url,
    })),
    ...calendarEvents.flatMap(e => getEventXTicketNotices(e, dayAfter(today, -1))
      .filter(n => n.postedAt.slice(0,10) >= start).map(n => ({
        id: e.id + '/' + n.sourceUrl + '/' + n.visitOn, shop: shopFor(e.id, e.venueLabel, e.prefecture),
        name: e.title, at: n.postedAt, subject: n.visitOn.replaceAll('-', '/') + ' 入場分の整理券案内',
        href: '/tickets/#event=' + e.id + '&visit=' + n.visitOn, source: n.sourceUrl,
      }))),
  ].sort((a,b) => b.at.localeCompare(a.at));
  return {today, until, calendar, receptionDays, outings, articles, changes};
}
export type Activity = ReturnType<typeof makeActivity>;
export type ReceptionRow = Activity['receptionDays'][number]['receptions'][number];
