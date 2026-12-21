import { venueEvents } from './event-catalog';
import { featureForSeries } from './guides';
import reminders from './ticket-reminders.json';
import { pressReleaseImages, type PressReleaseImage } from './press-release-images';

// Keep the original press images intact and serve the downloaded covers locally.
const downloadedCovers = new Map<string, Partial<PressReleaseImage>>([
  [pressReleaseImages['clinic-nurse-mascot-2026']!.url, { url: '/home-features/clinic-nurse-mascots.jpg' }],
  [pressReleaseImages['chiikawa-pocket5-ikebukuro-2026']!.url, { url: '/home-features/pocket-popup-5.png' }],
  [pressReleaseImages['omiya-popup-2026']!.url, { url: '/home-features/omiya-popup.jpg', credit: 'そごう・西武／©nagano' }],
  [pressReleaseImages['chiikawa-seven-eleven-winter-2026']!.url, { url: '/home-features/seven-winter.jpg' }],
  [pressReleaseImages['chiikawa-bakery-nagoya-2026']!.url, { url: '/home-features/bakery-nagoya.jpg' }],
]);

function homeCover(image?: PressReleaseImage): PressReleaseImage | undefined {
  return image ? { ...image, ...downloadedCovers.get(image.url) } : undefined;
}

const clinicFeatureEnd = venueEvents
  .filter(event => event.seriesLabel === 'ちいかわクリニック')
  .reduce((latest, event) => event.end > latest ? event.end : latest, '2026-12-20');

export type Feature = {
  title: string;
  url: string;
  start: string;
  end: string;
  priority: number;
  override: boolean;
  reminderIds: string[];
  image?: PressReleaseImage;
  imageEnd?: string;
  headline?: string;
  venue?: string;
  prefecture?: string;
};

// Editorial cover dates control placement only, not event dates or availability (inclusive JST).
export const featuredOverrides: Omit<Feature, 'override' | 'reminderIds'>[] = [
  {
    title: 'ちいかわクリニック',
    headline: '開催・整理券を\nチェック',
    url: '/clinic/',
    start: '2026-12-13', end: clinicFeatureEnd, priority: 1,
    image: homeCover(pressReleaseImages['clinic-nurse-mascot-2026']),
  },
  {
    title: 'セブン×ちいかわ\n冬のコラボフェア',
    headline: '冬のおやつ、\nちいかわ。',
    url: '/news/chiikawa-seven-eleven-winter-2026/',
    start: '2026-12-17', end: '2026-12-24', priority: 0,
    image: homeCover(pressReleaseImages['chiikawa-seven-eleven-winter-2026']),
  },
];

const grouped = new Map<string, Feature>();
const articleCounts = new Map<string, number>();
for (const event of venueEvents) if (event.url.startsWith('/news/')) articleCounts.set(event.url, (articleCounts.get(event.url) ?? 0) + 1);
for (const event of venueEvents) {
  const guide = featureForSeries(event.seriesLabel);
  const sharedArticle = event.url.startsWith('/news/') && (articleCounts.get(event.url) ?? 0) > 1;
  const url = guide?.url ?? (sharedArticle ? event.url : `/tickets/#event=${event.id}`);
  // The curated clinic cover already represents these events.
  if (url === '/clinic/') continue;
  const title = guide?.label ?? (sharedArticle ? event.title : event.venueLabel && !event.title.includes(event.venueLabel) ? `${event.title}（${event.venueLabel}）` : event.title);
  const articleSlug = event.url.match(/^\/news\/([^/]+)\//)?.[1];
  const candidate = pressReleaseImages[event.id] ?? (articleSlug ? pressReleaseImages[articleSlug] : undefined);
  // Reference images from another venue must not imply they depict this venue.
  const image = candidate?.caption ? undefined : homeCover(candidate);
  const existing = grouped.get(url);
  if (existing) {
    if (event.start < existing.start) existing.start = event.start;
    if (event.end > existing.end) existing.end = event.end;
    existing.reminderIds.push(event.id);
    // Never label a series-wide date range with one venue.
    existing.venue = undefined;
    existing.prefecture = undefined;
    if (!existing.image && image) { existing.image = image; existing.imageEnd = event.end; }
    else if (image && existing.image?.url === image.url && (!existing.imageEnd || event.end > existing.imageEnd)) existing.imageEnd = event.end;
  } else {
    const venue = !guide && !sharedArticle ? event.venueLabel : undefined;
    grouped.set(url, {
      title, url, start: event.start, end: event.end, priority: 0, override: false,
      reminderIds: [event.id], image, imageEnd: image ? event.end : undefined,
      venue, prefecture: venue ? event.prefecture : undefined,
    });
  }
}
export const featureReminders = reminders.map(({id, firstReminderDate, lastReminderDate}) => ({id, firstReminderDate, lastReminderDate}));
export const homeFeatures: Feature[] = [...featuredOverrides.map(item => ({ ...item, override: true, reminderIds: [] })), ...grouped.values()];
