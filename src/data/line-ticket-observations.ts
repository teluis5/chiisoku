import data from './line-ticket-observations.json';
import venues from './line-ticket-venues.json';
import { getTicketStatus, type CalendarEvent } from './events';
import type { Reception } from './ticket-navigator-view';

type LineSlot = { slot: string; startsAt?: string };
export type ObservedLineTicket = {
  day: string;
  url: string;
  method: '整理券' | '先着' | '抽選';
  slots: LineSlot[];
};

const byEvent = data as Record<string, ObservedLineTicket[]>;
const publicFoundation = /^\/(2007306327-qpN4VkXk|2006571323-Ve6JEwbq)\/event\/([A-Za-z0-9]+)\/booth\/$/;
const boothGroup = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const clock = '(?:[01]\\d|2[0-3]):[0-5]\\d';
const slotPattern = new RegExp(`^${clock}(?:-${clock})?$`);
const startPattern = new RegExp(`^\\d{4}-\\d{2}-\\d{2}T${clock}\\+09:00$`);
const isDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

export function publicLineTicketKey(value: string): string | undefined {
  try {
    const url = new URL(value);
    const path = publicFoundation.exec(url.pathname);
    if (url.origin !== 'https://miniapp.line.me' || url.username || url.password || url.hash || !path) return;
    const group = url.searchParams.get('boothGroupItemID');
    const event = url.searchParams.get('eventID');
    const spa = url.searchParams.get('spa');
    if ([...url.searchParams.keys()].some(key => !['boothGroupItemID', 'eventID', 'spa'].includes(key))
      || new Set(url.searchParams.keys()).size !== url.searchParams.size
      || (event !== null && event !== path[2]) || (spa !== null && (spa !== '1' || !path[1].startsWith('2006571323-')))) return;
    if (group !== null && !boothGroup.test(group)) return;
    return `${url.pathname}${group ?? ''}`;
  } catch {
    return;
  }
}

export function getObservedLineTickets(event: CalendarEvent, today: string): ObservedLineTicket[] {
  return (byEvent[event.id] ?? []).flatMap(ticket => {
    if (!isDay(ticket.day) || ticket.day < today || ticket.day < event.start || ticket.day > event.end
      || !publicLineTicketKey(ticket.url) || !['整理券', '先着', '抽選'].includes(ticket.method)) return [];
    const status = getTicketStatus(event, ticket.day);
    if (status === 'free' || status === 'closed') return [];
    const free = event.freeEntryFrom?.[ticket.day];
    const slots = ticket.slots.filter(({ slot }) => slotPattern.test(slot) && (!free || slot.split('-').at(-1)! < free));
    return slots.length ? [{ ...ticket, slots }] : [];
  });
}

export const lineTicketVenues = venues;

export function getStandaloneLineTicketEvents(today: string): (CalendarEvent & { place: string })[] {
  return venues.flatMap(venue => {
    const days = (byEvent[venue.id] ?? []).map(ticket => ticket.day).filter(day => isDay(day) && day >= today).sort();
    if (!days.length) return [];
    return [{
      id: venue.id, title: venue.venue, seriesLabel: venue.sourceTitle, venueLabel: venue.venue, place: venue.place,
      prefecture: venue.prefecture, officialUrl: venue.officialUrl, url: venue.officialUrl,
      category: 'イベント' as const, start: days[0], end: days[days.length - 1],
    }];
  });
}

export function addObservedReceptions(existing: Reception[], tickets: ObservedLineTicket[]): Reception[] {
  const rows = new Map<string, Reception>();
  for (const ticket of tickets) {
    if (existing.some(reception => reception.visit && reception.visit <= ticket.day
      && (reception.visitEnd ?? reception.visit) >= ticket.day)) continue;
    for (const { startsAt } of ticket.slots) {
      if (!startsAt || !startPattern.test(startsAt) || !Number.isFinite(Date.parse(startsAt))
        || !isDay(startsAt.slice(0, 10)) || startsAt.slice(0, 10) > ticket.day) continue;
      const [day, at] = [startsAt.slice(0, 10), startsAt.slice(11, 16)];
      const key = `${day}/${at}/${ticket.day}`;
      const prior = rows.get(key);
      const label = `LINE${ticket.method}`;
      rows.set(key, { day, at, visit: ticket.day, label: prior && prior.label !== label ? 'LINE整理券' : label, notify: false });
    }
  }
  return [...existing, ...rows.values()];
}
