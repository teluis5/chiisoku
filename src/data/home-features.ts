import { venueEvents } from './event-catalog';
import { featureForSeries } from './guides';
import reminders from './ticket-reminders.json';
import { pressReleaseImages, type PressReleaseImage } from './press-release-images';

// Optional editorial promotions. Dates are inclusive JST calendar dates.
export const featuredOverrides: { title: string; url: string; start: string; end: string; priority: number }[] = [];
type Feature = { title: string; url: string; start: string; end: string; priority: number; override: boolean; reminderIds: string[]; image?: PressReleaseImage; imageEnd?: string };
const grouped = new Map<string, Feature>();
const articleCounts = new Map<string, number>();
for (const event of venueEvents) if (event.url.startsWith('/news/')) articleCounts.set(event.url, (articleCounts.get(event.url) ?? 0) + 1);
for (const event of venueEvents) {
  const guide = featureForSeries(event.seriesLabel);
  const sharedArticle = event.url.startsWith('/news/') && (articleCounts.get(event.url) ?? 0) > 1;
  const url = guide?.url ?? (sharedArticle ? event.url : `/tickets/${event.id}/`);
  const title = guide?.label ?? (sharedArticle ? event.title : event.venueLabel && !event.title.includes(event.venueLabel) ? `${event.title}（${event.venueLabel}）` : event.title);
  const articleSlug = event.url.match(/^\/news\/([^/]+)\//)?.[1];
  const candidate = pressReleaseImages[event.id] ?? (articleSlug ? pressReleaseImages[articleSlug] : undefined);
  // Reference images from another venue must not imply they depict this venue.
  const image = candidate?.caption ? undefined : candidate;
  const existing = grouped.get(url);
  if (existing) {
    if (event.start < existing.start) existing.start = event.start;
    if (event.end > existing.end) existing.end = event.end;
    existing.reminderIds.push(event.id);
    if (!existing.image && image) { existing.image = image; existing.imageEnd = event.end; }
    else if (image && existing.image?.url === image.url && (!existing.imageEnd || event.end > existing.imageEnd)) existing.imageEnd = event.end;
  } else grouped.set(url, { title, url, start: event.start, end: event.end, priority: 0, override: false, reminderIds: [event.id], image, imageEnd: image ? event.end : undefined });
}
export const featureReminders = reminders.map(({id, firstReminderDate, lastReminderDate}) => ({id, firstReminderDate, lastReminderDate}));
export const homeFeatures: Feature[] = [...featuredOverrides.map(item => ({ ...item, override: true, reminderIds: [] })), ...grouped.values()];
