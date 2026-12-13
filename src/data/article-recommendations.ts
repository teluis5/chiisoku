import { plannedOutings } from './event-catalog';
import { events, type CalendarEvent } from './events';
import { news, type NewsItem } from './news';
import popularity from './popular-articles.json';
import { shops } from './shops';
import { straightLineDistanceKm } from './distance';

const eventsById = new Map(events.map(event => [event.id, event]));
const outingsById = new Map(plannedOutings.map(outing => [outing.id, outing]));
const shopsById = new Map(shops.map(shop => [shop.id, shop]));
const popularRank = new Map(popularity.entries.map((entry, index) => [entry.slug, index]));
const maxDistanceKm = 15;

function articleEvent(article: NewsItem) {
  return eventsById.get(article.calendarEventId ?? article.slug);
}

function series(event?: CalendarEvent) {
  if (!event || event.category !== 'イベント') return undefined;
  return event.seriesLabel ?? (event.title.startsWith('ちいかわPOP UP STORE') ? 'ちいかわPOP UP STORE' : undefined);
}

function hasSharedDate(first: CalendarEvent, second: Pick<CalendarEvent, 'start' | 'end' | 'closedDates'>, today: string) {
  const start = [first.start, second.start, today].sort().at(-1)!;
  const end = first.end < second.end ? first.end : second.end;
  const closed = new Set([...(first.closedDates ?? []), ...(second.closedDates ?? [])]);
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
  return days > [...closed].filter(day => start <= day && day <= end).length;
}

export function relatedArticles(article: NewsItem, today: string, excludeSlugs: string[] = []) {
  const current = articleEvent(article);
  const isVenueArticle = current?.category === 'イベント';
  const afterEnd = isVenueArticle && current.end < today;
  const currentSeries = series(current);

  return news.flatMap(candidate => {
    if (candidate.slug === article.slug || candidate.noindex || excludeSlugs.includes(candidate.slug) || candidate.date > today) return [];
    const event = articleEvent(candidate);
    const isVenue = event?.category === 'イベント';
    const sameSeries = Boolean(currentSeries && currentSeries === series(event));
    const sameArea = Boolean(isVenueArticle && isVenue && current.prefecture && current.prefecture === event.prefecture);
    const overlaps = Boolean(isVenueArticle && isVenue && hasSharedDate(current, event, today));
    const editorial = article.relatedSlugs?.indexOf(candidate.slug) ?? -1;
    const characters = candidate.characters.filter(name => article.characters.includes(name)).length;
    const sameCategory = candidate.category === article.category;
    const rank = popularRank.get(candidate.slug);
    if (!sameSeries && !sameArea && !overlaps && editorial < 0 && !characters && !sameCategory && rank === undefined) return [];
    const ended = isVenue && event.end < today;
    const alternative = afterEnd && isVenue && !ended && (sameArea || sameSeries);

    const priority = [
      Number(alternative), Number(!isVenueArticle || !ended),
      Number(sameSeries), Number(sameArea), Number(overlaps), Number(editorial >= 0),
      editorial >= 0 ? -editorial : 0, Number(sameCategory && characters > 0), characters,
      Number(sameCategory), -(rank ?? popularity.entries.length),
    ];
    return [{ candidate, priority }];
  }).sort((a, b) => {
    for (const [index, value] of a.priority.entries()) {
      if (value !== b.priority[index]) return b.priority[index] - value;
    }
    return b.candidate.date.localeCompare(a.candidate.date);
  }).slice(0, 4).map(({ candidate }) => candidate);
}

export function nearbyOutings(event: CalendarEvent, today: string) {
  const origin = outingsById.get(event.id);
  const { latitude, longitude } = origin ?? {};
  if (latitude === undefined || longitude === undefined) return [];

  return plannedOutings.flatMap(outing => {
    if (outing.id === event.id || outing.latitude === undefined || outing.longitude === undefined) return [];
    const distance = straightLineDistanceKm(latitude, longitude, outing.latitude, outing.longitude);
    if (distance > maxDistanceKm) return [];

    const candidate = eventsById.get(outing.id);
    if (outing.start && outing.end) {
      if (outing.end < today) return [];
      if (event.end >= today) {
        const overlap = outing.admissionPeriods?.some(period =>
          period.status !== 'closed' && hasSharedDate(event, period, today));
        if (!overlap) return [];
      }
    } else {
      const shop = shopsById.get(outing.id);
      const cutoff = event.end < today ? today : event.end;
      if (shop?.openedOn && shop.openedOn > cutoff) return [];
    }

    const article = news.find(item => !item.noindex && item.date <= today &&
      item.slug !== event.id && candidate?.url === `/news/${item.slug}/` &&
      (item.calendarEventId ?? item.slug) !== event.id);
    return [{ ...outing, articleSlug: article?.slug, href: article ? candidate!.url : outing.href, distance }];
  }).sort((a, b) => a.distance - b.distance || a.title.localeCompare(b.title, 'ja')).slice(0, 3);
}
