import { createHash } from 'node:crypto';
import { publicLineTicketKey, type ObservedLineTicket } from './line-ticket-observations';
import type { CollectedTicketLink } from './collected-ticket-links';
import { nextCalendarDate } from './ticket-reminder-dates.js';

export type ApplicationPeriod = { start: string; end: string; key: string };

export function applicationPeriods(start: string, end: string, observed: ObservedLineTicket[], collected: CollectedTicketLink[], application?: string) {
  // Friend profiles open an account shared by many bookings. They do not identify an application.
  const fallback = application && /^https:\/\//.test(application) && !/^https:\/\/(?:lin\.ee|page\.line\.me|line\.me)\//.test(application)
    && (!application.startsWith('https://miniapp.line.me/') || publicLineTicketKey(application)) ? application : undefined;
  const result: ApplicationPeriod[] = [];
  const boundaries = new Set([start, nextCalendarDate(end)]);
  for (const row of observed) { boundaries.add(row.day); boundaries.add(nextCalendarDate(row.day)); }
  for (const row of collected) { boundaries.add(row.start); boundaries.add(nextCalendarDate(row.end)); }
  const days = [...boundaries].sort();
  for (let i = 0; i < days.length - 1; i++) {
    const day = days[i];
    let urls = observed.filter(row => row.day === day).map(row => row.url);
    if (!urls.length) urls = collected.filter(row => row.start <= day && day <= row.end).map(row => row.url);
    if (!urls.length && fallback) urls = [fallback];
    const targets = [...new Set(urls.map(url => publicLineTicketKey(url) ?? url))];
    if (!targets.length) continue;
    const key = targets.length === 1 ? createHash('sha256').update(targets[0]).digest('hex').slice(0, 32) : '';
    const last = new Date(Date.parse(days[i + 1]) - 86400000).toISOString().slice(0, 10);
    const prior = result.at(-1);
    if (prior?.key === key && nextCalendarDate(prior.end) === day) prior.end = last;
    else result.push({ start: day, end: last, key });
  }
  return result;
}
