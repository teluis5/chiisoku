import { areas, features } from '../data/guides';
import { news } from '../data/news';
import { venueEvents } from '../data/event-catalog';
import { shops } from '../data/shops';
import { storeGuides, storeGuideIds } from '../data/store-guides';
import goodsData from '../data/goods.json';

type GoodsSearchData = { items?: { title: string; category: string; characters: string[]; shopName?: string; price?: number }[] };

export async function GET() {
  const articleEntries = news.filter(item => !item.noindex).map(item => ({
    title: item.title,
    summary: item.summary,
    category: item.category,
    date: item.date,
    characters: item.characters,
    url: `/news/${item.slug}/`,
  }));
  const eventEntries = venueEvents.map(event => ({
    title: event.title,
    summary: `${event.prefecture ?? ''} ${event.venueLabel ?? ''} ${event.start}〜${event.end} ${event.participationNote ?? ''}`.trim(),
    category: event.seriesLabel === '地域イベント' ? '地域イベント' : 'イベント会場',
    date: event.start,
    characters: [],
    url: `/tickets/${event.id}/`,
  }));
  const goodsEntries = ((goodsData as GoodsSearchData).items ?? []).map(item => ({
    title: item.title,
    summary: `${item.category} ${item.shopName ?? ''} ${item.price ? `${item.price}円` : ''}`.trim(),
    category: 'グッズ',
    date: '',
    characters: item.characters ?? [],
    url: `/items/?q=${encodeURIComponent(item.title)}`,
  }));
  const searchShops = [...shops, ...storeGuides.filter(guide => !shops.some(shop => shop.id === guide.id))];
  const shopEntries = searchShops.map(shop => ({
    title: shop.name,
    summary: `${shop.area} ${shop.prefecture} ${shop.place} ${shop.brand} ${shop.openedOn ?? ''} ${shop.openingHours ?? ''} ${shop.note ?? ''}`.trim(),
    category: '常設店・カフェ',
    date: '',
    characters: [],
    url: storeGuideIds.has(shop.id) ? `/shops/${shop.id}/` : shop.name === 'ちいかわパーク' ? '/chiikawa-park/' : `/shops/?q=${encodeURIComponent(shop.name)}`,
  }));
  const guideEntries = [
    ...areas, ...features,
    { title: 'ちいかわポップアップストア一覧', intro: '開催予定と整理券を日付で比較', url: '/popup/' },
    { title: '店舗別の再入荷・品切れ報告', intro: '在庫に関する公式投稿の記録', url: '/stock/' },
  ].map(({ title, intro, url }) => ({ title, summary: intro, category: '特集・ガイド', date: '', characters: [], url }));
  const entries = [...guideEntries, ...articleEntries, ...eventEntries, ...goodsEntries, ...shopEntries];
  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
