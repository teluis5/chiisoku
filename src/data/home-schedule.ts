import type { Feature } from './home-features';
import { isTicketReminderDay } from './ticket-reminder-dates.js';

type Reminder = { id: string; firstReminderDate: string; lastReminderDate: string };

export function selectFeatures(all: Feature[], reminders: Reminder[], today: string): Feature[] {
  const reception = (x: Feature) => reminders.some(r =>
    x.reminderIds.includes(r.id) && isTicketReminderDay(r.id, today, r.firstReminderDate, r.lastReminderDate)
  );
  const options = all
    .filter(x => x.end >= today && (!x.override || x.start <= today))
    .map(x => x.imageEnd && x.imageEnd < today ? { ...x, image: undefined } : x)
    .sort((a, b) => Number(b.override) - Number(a.override)
      || b.priority - a.priority
      || Number(reception(b)) - Number(reception(a))
      || Number(b.start <= today) - Number(a.start <= today)
      || (a.start <= today ? a.end.localeCompare(b.end) : a.start.localeCompare(b.start))
      || a.title.localeCompare(b.title, 'ja'));

  // Keep curated covers first, then alternate photos and timely stories.
  const ordered: Feature[] = [];
  while (options[0]?.override && ordered.length < 5) ordered.push(options.shift()!);
  let preferImage = true;
  while (options.length && ordered.length < 5) {
    const index = preferImage ? options.findIndex(x => x.image) : -1;
    ordered.push(options.splice(Math.max(index, 0), 1)[0]);
    preferImage = !preferImage;
  }
  return ordered;
}

export function featureLayout(item: Feature) {
  if (!item.image) return 'illustration';
  return item.venue && !item.headline ? 'ticket' : 'cover';
}

export function shortDay(day: string) {
  const date = new Date(day + 'T00:00:00Z');
  return { date: Number(day.slice(5, 7)) + '.' + day.slice(8), weekday: '日月火水木金土'[date.getUTCDay()] };
}

export type Outing = { id: string; title: string; venue?: string; start: string; singleDay: boolean };

// Match the calendar's Monday–Sunday week. Prefer two different opening days.
export function weeklyOpenings(events: Outing[], today: string) {
  const sunday = new Date(today + 'T00:00:00Z');
  sunday.setUTCDate(sunday.getUTCDate() + (7 - sunday.getUTCDay()) % 7);
  const end = sunday.toISOString().slice(0, 10);
  const upcoming = events.filter(x => today <= x.start && x.start <= end)
    .sort((a, b) => a.start.localeCompare(b.start));
  const [first, second] = upcoming;
  if (!second) return upcoming;
  return [first, upcoming.find(event => event.start !== first.start) ?? second];
}
