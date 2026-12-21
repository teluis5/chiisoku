// Build-time inventory shared with the private Web/PR TIMES and X editors.
// Do not ship this index, unpublished source text, or review decisions to clients.
import { news } from './news.ts';
import { events } from './events.ts';
import { features } from './guides.ts';
import { shops } from './shops.ts';
import { releaseProducts, releaseSeries } from './release-catalog.ts';
import { editorialUpdates, updatesFor, validateUpdates } from './editorial-updates.ts';

const targets = [
  ...news.map(item => {
    const event = events.find(entry => entry.id === (item.calendarEventId ?? item.slug));
    return {
      path: '/news/' + item.slug + '/', kind: 'news', title: item.title, summary: item.summary,
      category: item.category, sources: [item.source, ...(item.extraSources ?? []).map(entry => entry.url)],
      venue: event?.venueLabel ?? item.eventTitle?.venue, start: event?.start, end: event?.end,
      date: item.updatedDate ?? item.date, body: item.sections,
    };
  }),
  ...shops.filter(shop => shop.visit).map(shop => ({
    path: '/shops/' + shop.id + '/', kind: 'shop', title: shop.name,
    summary: shop.prefecture + ' ' + shop.place,
    sources: [shop.officialUrl, shop.visit?.accessUrl, shop.visit?.tipUrl, shop.visit?.admissionUrl].filter(Boolean),
    body: { visit: shop.visit, openingHours: shop.openingHours, openedOn: shop.openedOn },
  })),
  ...features.filter(feature => feature.url !== '/guides/releases/').map(feature => ({
    path: feature.url, kind: 'guide', title: feature.title, summary: feature.intro,
    label: feature.label, sources: [],
  })),
  { path: '/chiikawa-park/', kind: 'guide', title: 'ちいかわパーク 来場ガイド',
    label: 'ちいかわパーク', summary: '池袋の施設、入場案内、グッズ', sources: [] },
  ...Object.entries(releaseSeries).map(([id, entry]) => ({
    path: '/guides/releases/?series=' + id, kind: 'series', title: entry.title,
    label: entry.label, summary: entry.description, sources: [entry.source],
    body: releaseProducts.filter(product => product.series === id),
  })),
];
const paths = new Set(targets.map(item => item.path));
if (paths.size !== targets.length) throw new Error('Duplicate editorial target');
validateUpdates(editorialUpdates, paths);
export const editorialTargets = targets.map(item => ({ ...item, updates: updatesFor(item.path) }));
