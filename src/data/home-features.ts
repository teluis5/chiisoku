import { venueEvents } from './event-catalog';
import { featureForSeries } from './guides';
import reminders from './ticket-reminders.json';

// Optional editorial promotions. Dates are inclusive JST calendar dates.
export const featuredOverrides: { title: string; url: string; start: string; end: string; priority: number }[] = [];
type Feature = { title: string; url: string; start: string; end: string; priority: number; override: boolean; reminderIds: string[] };
const grouped = new Map<string, Feature>();
for (const event of venueEvents) {
  const guide = featureForSeries(event.seriesLabel);
  const url = guide?.url ?? `/tickets/${event.id}/`;
  const title = guide?.label ?? (event.venueLabel && !event.title.includes(event.venueLabel) ? `${event.title}（${event.venueLabel}）` : event.title);
  const existing = grouped.get(url);
  if (existing) {
    if (event.start < existing.start) existing.start = event.start;
    if (event.end > existing.end) existing.end = event.end;
    existing.reminderIds.push(event.id);
  } else grouped.set(url, { title, url, start: event.start, end: event.end, priority: 0, override: false, reminderIds: [event.id] });
}
export const featureReminders = reminders.map(({id, firstReminderDate, lastReminderDate}) => ({id, firstReminderDate, lastReminderDate}));
export const homeFeatures: Feature[] = [...featuredOverrides.map(item => ({ ...item, override: true, reminderIds: [] })), ...grouped.values()];
